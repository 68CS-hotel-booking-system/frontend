import { expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { addIsoDays, vnTodayIso } from '@/shared/lib/business-time'
import { ClientBookingConfirmation } from './ClientBookingConfirmation'

const hotelId = '11111111-1111-4111-8111-111111111111'
const bookingId = '22222222-2222-4222-8222-222222222222'
const customerId = '33333333-3333-4333-8333-333333333333'

function renderConfirmation(status: string, actualHotelId = hotelId, expiresAt = '2099-01-01T00:00:00Z') {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
  client.setQueryData(['bookings', 'client-confirmation', customerId, bookingId], {
    id: bookingId, hotelId: actualHotelId, status, bookingCode: 'TEST-BOOKING',
    checkIn: '2099-01-10', checkOut: '2099-01-12', nights: 2, adults: 1, children: 0,
    booker: { fullName: 'Test User', phone: '0901234567' },
    guest: { fullName: 'Test User', phone: '0901234567', email: 'test@example.com' },
    items: [{ roomTypeName: 'Deluxe' }], totalAmount: 1100000, currency: 'VND', expiresAt,
    createdAt: '2026-11-18T10:00:00Z',
    roomSubtotalAmount: 1100000, surchargeAmount: 0, discountAmount: 0,
  })
  return renderToStaticMarkup(<QueryClientProvider client={client}><MemoryRouter>
    <ClientBookingConfirmation hotelId={hotelId} bookingId={bookingId} customerId={customerId} />
  </MemoryRouter></QueryClientProvider>)
}

it('lets the customer pay or cancel an active pending booking from the confirmation page', () => {
  const markup = renderConfirmation('PENDING_PAYMENT')
  expect(markup).toContain('aria-label="VNPay"')
  expect(markup).toContain('Đang lấy mã QR từ VNPay')
  expect(markup).not.toContain('Hiện mã QR')
  expect(markup).toContain('Hoàn tất thanh toán')
  expect(markup).toContain('Hạn thanh toán')
  expect(markup).not.toContain('Giữ phòng còn')
  expect(markup).toContain('pending-pay-steps')
  expect(markup).toContain('pending-pay-card-footer')
  expect(markup).toContain('Hủy đặt phòng')
})

it('closes payment and cancel options when the hold expires before the booking status updates', () => {
  const markup = renderConfirmation('PENDING_PAYMENT', hotelId, '2000-01-01T00:00:00Z')
  expect(markup).toContain('00:00')
  expect(markup).toContain('Đã hết hạn thanh toán')
  expect(markup).not.toContain('Đã hết thời gian giữ phòng')
  expect(markup).not.toContain('Hiện mã QR')
  expect(markup).not.toContain('aria-label="VNPay"')
  expect(markup).not.toContain('Hủy đặt phòng')
})

it.each(['CONFIRMED', 'CANCELLED', 'EXPIRED'])('does not offer payment or pending cancellation for a %s booking', status => {
  const markup = renderConfirmation(status)
  expect(markup).not.toContain('aria-label="VNPay"')
  expect(markup).not.toContain('Hủy đặt phòng')
})

it('does not offer payment when the booking belongs to another hotel', () => {
  const markup = renderConfirmation('PENDING_PAYMENT', customerId)
  expect(markup).toContain('Đơn đặt phòng không thuộc khách sạn này')
  expect(markup).not.toContain('aria-label="VNPay"')
})

it('shows standard check-in/out times and non-refundable 0% warning before VNPay payment for same-day bookings', () => {
  const today = vnTodayIso()
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
  client.setQueryData(['bookings', 'client-confirmation', customerId, bookingId], {
    id: bookingId, hotelId, status: 'PENDING_PAYMENT', bookingCode: 'TEST-SAMEDAY',
    checkIn: today, checkOut: addIsoDays(today, 1), nights: 1, adults: 2, children: 0,
    standardCheckInTime: '14:00:00', standardCheckOutTime: '12:00:00',
    cancellationPolicy: 'FLEXIBLE', freeCancellationUntil: null, partialRefundUntil: null,
    booker: { fullName: 'Test User', phone: '0901234567' },
    guest: { fullName: 'Test User', phone: '0901234567', email: 'test@example.com' },
    items: [{ roomTypeName: 'Deluxe' }], totalAmount: 1100000, currency: 'VND', expiresAt: '2099-01-01T00:00:00Z',
    createdAt: '2026-12-09T10:00:00Z',
    roomSubtotalAmount: 1100000, surchargeAmount: 0, discountAmount: 0,
  })
  const markup = renderToStaticMarkup(<QueryClientProvider client={client}><MemoryRouter>
    <ClientBookingConfirmation hotelId={hotelId} bookingId={bookingId} customerId={customerId} />
  </MemoryRouter></QueryClientProvider>)
  expect(markup).toContain('Nhận từ 14:00 · Trả trước 12:00')
  expect(markup).toContain('Đơn đặt trong ngày — Không hoàn tiền (0%)')
  expect(markup).toContain('hoàn 0 ₫')
})
