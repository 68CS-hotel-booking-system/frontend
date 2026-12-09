import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert } from 'antd'
import { Clock3 } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router'
import { ApiError, errorMessage } from '@/shared/api/api-error'
import { blockNonPhoneKeyDown, sanitizeInputEvent, sanitizePhoneInput } from '@/shared/lib/numeric-input'
import {
  cancellationPolicyLabel,
  computePolicyDeadlines,
  describeHotelCancellationPolicy,
  formatVnDateTime,
  type CancellationPolicyConfig,
} from '@/shared/lib/cancellation-policy'
import { bookerFormSchema, type BookerForm } from '../api/booking-api'
import { checkoutContacts, checkoutDetailHref, checkoutDate, checkoutMoney, type CheckoutSelection } from '../model/client-checkout'
import { useClientCheckout } from '../hooks/use-client-checkout'
import { CheckoutVoucher } from '@/features/vouchers'
import { CheckoutPriceDetails } from './CheckoutPriceDetails'
import { AdminBookingNotice } from './AdminBookingNotice'
import '@/shared/styles/checkout-reference.css'

interface Props {
  selection: CheckoutSelection
  user: { id: string; fullName: string; email: string; phone: string | null; emailVerified: boolean; roles?: string[] }
  hotelName: string
  roomName: string
  coverUrl?: string
  checkInTime: string
  checkOutTime: string
  cancellationPolicy?: Partial<CancellationPolicyConfig>
  initialPrice?: { totalAmount: number; currency: string }
}
export function ClientBookingCheckout({ selection, user, hotelName, roomName, coverUrl, checkInTime, checkOutTime, cancellationPolicy, initialPrice }: Props) {
  const flow = useClientCheckout(selection, user.id, initialPrice)
  const [changeGuest, setChangeGuest] = useState(false)
  const [failedCover, setFailedCover] = useState<string>()
  const [now] = useState(Date.now)
  const policyDeadlines = computePolicyDeadlines(cancellationPolicy, selection.stay.checkIn, checkInTime, now)
  const profile = { fullName: user.fullName, email: user.email, phone: user.phone ?? '' }
  const form = useForm<BookerForm>({ resolver: zodResolver(bookerFormSchema), values: profile, resetOptions: { keepDirtyValues: true } })
  void form.formState.dirtyFields
  const location = useLocation()
  const profileComplete = bookerFormSchema.safeParse(profile).success
  const busy = flow.submit.isPending
  const quoteReady = flow.available && Boolean(flow.current) && !flow.quote.isFetching && !flow.quote.isError
  const admin = user.roles?.includes('ADMIN') === true
  const disabled = admin || busy || !quoteReady || !profileComplete || !user.emailVerified || flow.needsAcceptance
  const detailHref = checkoutDetailHref(selection)
  const dates = `${checkoutDate(selection.stay.checkIn)} → ${checkoutDate(selection.stay.checkOut)}`
  const guests = `${selection.stay.adults} người lớn${selection.stay.children > 0 ? `, ${selection.stay.children} trẻ em` : ''}`
  const tripRows = [
    { label: 'Ngày lưu trú', value: dates, note: flow.current ? `${flow.current.nights} đêm` : null },
    { label: 'Khách', value: guests },
    { label: 'Hạng phòng', value: roomName },
  ]
  const confirmLabel = busy ? 'Đang xác nhận…' : 'Xác nhận đặt phòng'
  async function confirm(values: BookerForm) {
    if (disabled) return
    try { await flow.reserve(checkoutContacts(user, changeGuest, values)) }
    catch (error) {
      if (changeGuest && error instanceof ApiError) for (const field of error.errors) {
        const name = field.field.replace(/^guest\./, '')
        if (['fullName', 'email', 'phone'].includes(name) && !field.field.startsWith('booker.')) form.setError(name as keyof BookerForm, { type: 'server', message: field.message })
      }
    }
  }
  if (admin) return <div className="client-checkout"><AdminBookingNotice /></div>
  if (flow.submit.data) return <Navigate to={`/stays/${selection.hotelId}/booking/${flow.submit.data.id}`} replace />
  return <div className="client-checkout checkout-reference">
    <Link className="checkout-back" to={detailHref}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16" aria-hidden="true"><path d="M19 12H5m7 7-7-7 7-7" /></svg>
      Quay lại chọn phòng
    </Link>
    <header className="checkout-heading">
      <h1>Xác nhận đặt phòng</h1>
      <p>Kiểm tra thông tin người nhận phòng và tổng tiền trước khi xác nhận.</p>
      <ol className="checkout-steps" aria-label="Các bước đặt phòng">
        <li className="checkout-step-done"><span aria-hidden="true">✓</span>Chọn phòng</li>
        <li aria-current="step"><span aria-hidden="true">2</span>Thông tin</li>
        <li><span aria-hidden="true">3</span>Thanh toán</li>
      </ol>
    </header>
    <div className="checkout-columns">
      <form id="checkout-form" className="checkout-form" noValidate onSubmit={form.handleSubmit(confirm)} aria-busy={busy}>
      <section className="checkout-trip">
        <h2>Chuyến đi của bạn</h2>
        <div className="checkout-trip-rows">
          {tripRows.map(({ label, value, note }) => <div className="checkout-trip-row" key={label}>
            <div>
              <span>{label}</span>
              <p>{value}{note && <small> · {note}</small>}</p>
            </div>
            <Link to={detailHref} aria-label={`Chỉnh sửa ${label.toLocaleLowerCase('vi-VN')}`}>Chỉnh sửa</Link>
          </div>)}
        </div>
      </section>
      <section className="checkout-section"><h2>Thông tin người nhận phòng</h2>
        <p className="checkout-section-description">Thông tin này được dùng để liên hệ khi nhận phòng.</p>
        {!profileComplete && <Alert type="warning" showIcon title="Cần hoàn thiện thông tin tài khoản" description={<span>Kiểm tra họ tên, email và số điện thoại liên hệ (tối đa 20 ký tự) trước khi đặt phòng. <Link to={`/account?returnTo=${encodeURIComponent(location.pathname + location.search)}`}>Cập nhật hồ sơ</Link></span>} />}
        {!user.emailVerified && <Alert type="warning" showIcon title="Vui lòng xác minh email tài khoản trước khi đặt phòng." />}
        <fieldset disabled={busy} aria-label="Thông tin người nhận phòng">
          <div className="checkout-contact-fields">{(['fullName', 'email', 'phone'] as const).map(name => <label key={name} htmlFor={`checkout-${name}`}><span>{{ fullName: 'Họ và tên người nhận', phone: 'Số điện thoại liên hệ', email: 'Địa chỉ email' }[name]}</span><input {...form.register(name)} id={`checkout-${name}`} type={name === 'phone' ? 'tel' : name === 'email' ? 'email' : 'text'} inputMode={name === 'phone' ? 'tel' : undefined} onKeyDown={name === 'phone' ? blockNonPhoneKeyDown : undefined} onInput={name === 'phone' ? event => sanitizeInputEvent(event, sanitizePhoneInput) : undefined} readOnly={!changeGuest} autoComplete={name === 'fullName' ? 'name' : name === 'phone' ? 'tel' : 'email'} maxLength={name === 'fullName' ? 100 : name === 'phone' ? 20 : 255} aria-invalid={Boolean(form.formState.errors[name])} aria-describedby={form.formState.errors[name] ? `checkout-${name}-error` : undefined} />{form.formState.errors[name] && <span className="checkout-field-error" role="alert" id={`checkout-${name}-error`}>{form.formState.errors[name]?.message}</span>}</label>)}</div>
          <label className="checkout-checkbox"><input type="checkbox" checked={changeGuest} onChange={event => { setChangeGuest(event.target.checked); if (!event.target.checked) form.reset(profile, { keepDirtyValues: false, keepDirty: false, keepErrors: false }) }} /><span>Người nhận phòng khác với người đặt</span></label>
          <p className="checkout-muted">{changeGuest ? 'Thông tin này chỉ áp dụng cho đơn đặt phòng, không thay đổi hồ sơ tài khoản.' : 'Tích ô phía trên nếu người nhận phòng có thông tin khác.'}</p>
        </fieldset>
      </section>
      <section className="checkout-policies">
        <h2>Chính sách và điều khoản</h2>
        <dl>
          <div><dt>Nhận phòng</dt><dd>Từ {checkInTime.slice(0, 5)}</dd></div>
          <div><dt>Trả phòng</dt><dd>Trước {checkOutTime.slice(0, 5)}</dd></div>
          <div><dt>Chính sách hủy</dt><dd>{cancellationPolicyLabel(policyDeadlines.config.cancellationPolicy)} — {describeHotelCancellationPolicy(policyDeadlines.config)}</dd></div>
          {policyDeadlines.freeUntilMs !== null && (
            <div><dt>Hạn hủy miễn phí 100%</dt><dd>Trước {formatVnDateTime(policyDeadlines.freeUntilMs)}</dd></div>
          )}
          {policyDeadlines.partialUntilMs !== null && (
            <div><dt>Hạn hoàn {policyDeadlines.config.partialRefundPercent}%</dt><dd>Trước {formatVnDateTime(policyDeadlines.partialUntilMs)}</dd></div>
          )}
          <div><dt>Hoàn tiền</dt><dd>Hoàn về tài khoản/thẻ VNPay đã thanh toán ban đầu</dd></div>
        </dl>
        {(policyDeadlines.isNonRefundableNow || policyDeadlines.isPastFreeWindow) && (
          <div className="checkout-policy-notice" role="note" aria-label="Lưu ý điều kiện hoàn hủy">
            <span className="checkout-policy-notice-icon" aria-hidden="true">
              <Clock3 size={18} strokeWidth={2} />
            </span>
            <div className="checkout-policy-notice-body">
              <strong>
                {policyDeadlines.isNonRefundableNow
                  ? (policyDeadlines.isSameDayBooking
                      ? 'Đặt sát giờ nhận phòng — Không hoàn tiền (0%)'
                      : 'Không hoàn tiền sau khi thanh toán (0%)')
                  : 'Đặt sát giờ nhận phòng'}
              </strong>
              <p>
                {policyDeadlines.isNonRefundableNow
                  ? 'Đơn đặt này không áp dụng hoàn tiền nếu bạn hủy sau khi thanh toán hoặc không đến nhận phòng (0 ₫).'
                  : `Đơn đã qua mốc hủy miễn phí 100%; nếu hủy trước ${formatVnDateTime(policyDeadlines.partialUntilMs!)} sẽ được hoàn ${policyDeadlines.config.partialRefundPercent}%, sau mốc này hoàn 0%.`}
              </p>
            </div>
          </div>
        )}
      </section>
    </form>
    <aside id="checkout-price-details" className="checkout-stay-summary" aria-label="Tóm tắt đặt phòng" tabIndex={-1}>
      <div className="checkout-hotel">
        {coverUrl && coverUrl !== failedCover && <img src={coverUrl} alt="" width="72" height="72" onError={() => setFailedCover(coverUrl)} />}
        <div><span>Khách sạn</span><h2>{hotelName}</h2><p>{roomName}</p></div>
      </div>
      <CheckoutVoucher
        vouchers={flow.vouchers?.data}
        vouchersLoading={flow.vouchers?.isPending}
        roomSubtotalAmount={flow.current?.roomSubtotalAmount}
        currency={flow.current?.currency}
        appliedCode={flow.voucherCode}
        appliedDiscountAmount={flow.current?.discountAmount}
        errorText={flow.voucherError}
        disabled={busy || flow.uncertain || flow.quote.isFetching || flow.applyingVoucher}
        onApply={flow.changeVoucher}
        onRemove={() => void flow.changeVoucher(undefined)}
      />
      <section className="checkout-quote" aria-live="polite">
        {flow.availability.isFetching && <p role="status">Đang kiểm tra phòng trống…</p>}
        {flow.availability.isError && <Alert type="error" title="Không kiểm tra được phòng trống" description={errorMessage(flow.availability.error)} action={<button type="button" onClick={() => void flow.availability.refetch()}>Thử lại</button>} />}
        {!flow.availability.isPending && !flow.availability.isFetching && !flow.availability.isError && !flow.available && <Alert type="warning" title="Phòng không còn phù hợp với lựa chọn này" description={<Link to={checkoutDetailHref(selection)}>Quay lại chọn phòng hoặc đổi ngày lưu trú</Link>} />}
        {flow.available && flow.quote.isFetching && <p role="status">Đang cập nhật báo giá…</p>}
        {flow.available && flow.quote.isError && <Alert type="error" title="Không lấy được báo giá" description={errorMessage(flow.quote.error)} action={<button type="button" onClick={() => void flow.quote.refetch()}>Thử lại</button>} />}
        {quoteReady && flow.current && <CheckoutPriceDetails quote={flow.current} />}
        {flow.priceChanged && quoteReady && <div className="checkout-price-changed" role="alert"><strong>Báo giá đã thay đổi</strong><p>Vui lòng kiểm tra chi tiết giá mới trước khi xác nhận.</p><label className="checkout-checkbox"><input type="checkbox" checked={!flow.needsAcceptance} disabled={busy} onChange={event => flow.acceptPrice(event.target.checked)} /><span>Tôi đồng ý với báo giá mới.</span></label></div>}
        {flow.submit.isError && <Alert type="error" showIcon title="Chưa thể xác nhận đặt phòng" description={errorMessage(flow.submit.error)} />}
        {flow.uncertain && <Alert type="warning" showIcon title="Chưa xác định được kết quả tạo đơn" description={<span>Kết nối bị gián đoạn sau khi gửi yêu cầu. Bạn có thể bấm xác nhận lại an toàn hoặc <Link to="/my-bookings">kiểm tra đơn đặt phòng của tôi</Link>.</span>} />}
        <button className="checkout-confirm" type="submit" form="checkout-form" disabled={disabled}>{confirmLabel}</button>
        <p className="checkout-submit-note">Xác nhận sẽ tạo đơn chờ thanh toán. Bạn chưa bị trừ tiền.</p>
      </section>
    </aside>
    </div>
    <div className="checkout-mobile-bar">
      <div>
        <a href="#checkout-price-details">Chi tiết giá</a>
        {quoteReady && flow.current && <strong>{checkoutMoney(flow.current.totalAmount, flow.current.currency)}</strong>}
      </div>
      <button className="checkout-confirm" type="submit" form="checkout-form" disabled={disabled}>{confirmLabel}</button>
    </div>
  </div>
}
