import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, errorMessage } from '@/shared/api/api-error'
import { getSession } from '@/shared/api/session'
import { usePublicHotelVouchers } from '@/features/vouchers'
import { createBooking, getAvailability, quoteStay, type BookerForm } from '../api/booking-api'
import { bookingIntentSignature, resolveBookingIdempotencyKey, type BookingIdempotencyState } from '../model/booking-idempotency'
import { hasInitialPriceChanged, quoteFingerprint, type CheckoutQuote, type CheckoutSelection } from '../model/client-checkout'

export function useClientCheckout(selection: CheckoutSelection, customerId: string, initialPrice?: { totalAmount: number; currency: string }) {
  const [voucherCode, setVoucherCode] = useState<string>()
  const [voucherError, setVoucherError] = useState<string>()
  const [applyingVoucher, setApplyingVoucher] = useState(false)
  const quoteInput = { ...selection.input, ...(voucherCode ? { voucherCode } : {}) }
  const client = useQueryClient()
  const inFlight = useRef(false)
  const idempotencyRef = useRef<BookingIdempotencyState | null>(null)
  const [replacement, setReplacement] = useState<CheckoutQuote>()
  const [accepted, setAccepted] = useState<string>()
  const [conflict, setConflict] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [uncertain, setUncertain] = useState(false)
  const availability = useQuery({ queryKey: ['bookings', 'checkout-availability', selection.hotelId, selection.stay], queryFn: ({ signal }) => getAvailability(selection.hotelId, selection.stay, signal), retry: false })
  const vouchers = usePublicHotelVouchers(selection.hotelId)
  const available = !unavailable && !availability.isError && !availability.isFetching && Boolean(availability.data?.roomTypes.some(room => room.roomTypeId === selection.roomTypeId && room.isAvailable))
  const quote = useQuery({ queryKey: ['bookings', 'checkout-quote', selection.hotelId, quoteInput], queryFn: ({ signal }) => quoteStay(selection.hotelId, quoteInput, signal), enabled: available, retry: false, staleTime: Infinity, refetchOnMount: 'always', refetchOnWindowFocus: false, refetchOnReconnect: false })
  const current = replacement ?? quote.data
  const fingerprint = current ? quoteFingerprint(current) : undefined
  const priceChanged = conflict || hasInitialPriceChanged(current, initialPrice, Boolean(voucherCode))
  const needsAcceptance = priceChanged && accepted !== fingerprint
  const submit = useMutation({ retry: false, mutationFn: async ({ booker, guest }: { booker: BookerForm; guest?: BookerForm }) => {
    const actorToken = getSession()?.accessToken
    if (!current || !available || quote.isFetching || quote.isError || needsAcceptance) throw new Error('Cần kiểm tra và xác nhận báo giá hiện tại.')
    const pendingRetrySignature = uncertain
      ? bookingIntentSignature({ hotelId: selection.hotelId, input: quoteInput, booker, guest, quotedTotalAmount: current.totalAmount })
      : null
    const isRetryingUncertainIntent = Boolean(pendingRetrySignature && idempotencyRef.current?.signature === pendingRetrySignature)

    let quotedTotalAmount = current.totalAmount
    if (!isRetryingUncertainIntent) {
      const stock = await getAvailability(selection.hotelId, selection.stay)
      if (!stock.roomTypes.some(room => room.roomTypeId === selection.roomTypeId && room.isAvailable)) {
        setUnavailable(true)
        throw new ApiError('Phòng đã chọn không còn phù hợp. Vui lòng quay lại chọn phòng khác.', { kind: 'http', status: 409, code: 'ROOM_UNAVAILABLE' })
      }
      const latest = await quoteStay(selection.hotelId, quoteInput)
      if (quoteFingerprint(latest) !== quoteFingerprint(current)) {
        setReplacement(latest); setAccepted(undefined); setConflict(true)
        return undefined
      }
      quotedTotalAmount = latest.totalAmount
    }
    // A logout/account switch during verification must not create an order as a different user.
    if (!actorToken || getSession()?.accessToken !== actorToken) throw new ApiError('Phiên đăng nhập đã thay đổi. Vui lòng tải lại trang để kiểm tra tài khoản trước khi đặt phòng.', { kind: 'http', status: 401, code: 'CHECKOUT_SESSION_CHANGED' })
    const idempotencyKey = resolveBookingIdempotencyKey(idempotencyRef, {
      hotelId: selection.hotelId,
      input: quoteInput,
      booker,
      guest,
      quotedTotalAmount,
    })
    try {
      const booking = await createBooking(selection.hotelId, quoteInput, booker, quotedTotalAmount, undefined, guest, idempotencyKey)
      idempotencyRef.current = null
      setUncertain(false)
      client.setQueryData(['bookings', 'client-confirmation', customerId, booking.id], booking)
      void client.invalidateQueries({ queryKey: ['bookings', 'list'] })
      void client.invalidateQueries({ queryKey: ['discovery', 'availability', selection.hotelId] })
      void client.invalidateQueries({ queryKey: ['bookings', 'checkout-availability', selection.hotelId] })
      return booking
    } catch (error) {
      if (error instanceof ApiError && (error.code === 'PRICE_CHANGED' || error.code === 'QUOTE_CHANGED')) {
        idempotencyRef.current = null
        setUncertain(false)
        setConflict(true); setAccepted(undefined)
        const updated = await quoteStay(selection.hotelId, quoteInput)
        setReplacement(updated)
        return undefined
      }
      if (error instanceof ApiError && error.status === 409) {
        idempotencyRef.current = null
        setUncertain(false)
      }
      if (!(error instanceof ApiError) || ['network', 'timeout', 'invalid-response'].includes(error.kind) || error.status >= 500) setUncertain(true)
      throw error
    }
  } })
  async function reserve(contacts: { booker: BookerForm; guest?: BookerForm }) {
    if (inFlight.current || submit.data) return
    inFlight.current = true
    try { return await submit.mutateAsync(contacts) } finally { inFlight.current = false }
  }
  async function changeVoucher(code?: string) {
    if (inFlight.current || uncertain || submit.data || applyingVoucher) return
    const normalized = code?.trim() ? code.trim().toUpperCase() : undefined
    if (!normalized) {
      setVoucherCode(undefined)
      setVoucherError(undefined)
      setReplacement(undefined)
      setAccepted(undefined)
      setConflict(false)
      submit.reset()
      return
    }
    setApplyingVoucher(true)
    setVoucherError(undefined)
    try {
      const nextInput = { ...selection.input, voucherCode: normalized }
      const validated = await quoteStay(selection.hotelId, nextInput)
      client.setQueryData(['bookings', 'checkout-quote', selection.hotelId, nextInput], validated)
      setVoucherCode(normalized)
      setReplacement(undefined)
      setAccepted(undefined)
      setConflict(false)
      submit.reset()
    } catch (error) {
      setVoucherError(errorMessage(error))
    } finally {
      setApplyingVoucher(false)
    }
  }
  return { voucherCode, voucherError, applyingVoucher, changeVoucher, vouchers, availability, available, quote, current, submit, reserve, uncertain, priceChanged, needsAcceptance, acceptPrice: (value: boolean) => setAccepted(value ? fingerprint : undefined) }
}
