import { useCallback, useContext, useState } from 'react'
import { Alert, Button, Modal, QRCode } from 'antd'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, UNSAFE_DataRouterContext, useBlocker } from 'react-router'
import { errorMessage } from '@/shared/api/api-error'
import { vnTodayIso } from '@/shared/lib/business-time'
import { PendingVnpayPayment } from '@/features/payments'
import { cancelCustomerBooking, getBooking } from '../api/booking-api'
import { CancellationDialog } from './CancellationDialog'
import { checkoutDate, checkoutMoney } from '../model/client-checkout'

const statusLabels: Record<string, string> = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  CONFIRMED: 'Đã xác nhận',
  CHECKED_IN: 'Đã nhận phòng',
  CHECKED_OUT: 'Đã trả phòng',
  EXPIRED: 'Hết hạn thanh toán',
  CANCELLED: 'Đã hủy',
  NO_SHOW: 'Khách không đến',
}

const dateTime = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
})

type Props = {
  hotelId: string
  bookingId: string
  customerId: string
  coverUrl?: string
}

export function ClientBookingConfirmation({ hotelId, bookingId, customerId, coverUrl }: Props) {
  const [failedCover, setFailedCover] = useState<string>()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [holdResolved, setHoldResolved] = useState(false)
  const [now] = useState(Date.now)
  const client = useQueryClient()
  const handleHoldResolved = useCallback(() => setHoldResolved(true), [])
  const query = useQuery({
    queryKey: ['bookings', 'client-confirmation', customerId, bookingId],
    queryFn: ({ signal }) => getBooking(bookingId, undefined, signal),
    retry: false,
  })

  if (query.isPending) return <div className="pending-pay" role="status">Đang tải đơn đặt phòng…</div>
  const booking = query.data
  if (!booking) return <div className="pending-pay">
    <Alert type="error" title="Không tải được đơn đặt phòng" description={errorMessage(query.error)}
      action={<button type="button" onClick={() => void query.refetch()}>Thử lại</button>} />
    <Link to="/my-bookings">Xem đơn đặt phòng của tôi</Link>
  </div>
  if (booking.hotelId !== hotelId) return <div className="pending-pay">
    <Alert type="error" title="Đơn đặt phòng không thuộc khách sạn này." />
    <Link to="/my-bookings">Xem đơn đặt phòng của tôi</Link>
  </div>

  const pending = booking.status === 'PENDING_PAYMENT'
  const deadlineMs = booking.expiresAt ? Date.parse(booking.expiresAt) : Number.POSITIVE_INFINITY
  const activeHold = pending && !holdResolved && (!Number.isFinite(deadlineMs) || deadlineMs > now)
  const status = statusLabels[booking.status] ?? booking.status
  const roomNames = booking.items.map(item => item.roomTypeName).join(', ')
  const stay = `${checkoutDate(booking.checkIn)} – ${checkoutDate(booking.checkOut)} · ${booking.nights} đêm`
  const guestCount = `${booking.adults} người lớn${booking.children > 0 ? ` · ${booking.children} trẻ em` : ''}`
  const checkInHhmm = (booking.standardCheckInTime ?? '14:00').slice(0, 5)
  const checkOutHhmm = (booking.standardCheckOutTime ?? '12:00').slice(0, 5)
  const freeMs = booking.freeCancellationUntil ? Date.parse(booking.freeCancellationUntil) : null
  const partialMs = booking.partialRefundUntil ? Date.parse(booking.partialRefundUntil) : null
  const isSameDay = booking.checkIn === vnTodayIso(new Date(now))
  const hasActiveFree = freeMs !== null && Number.isFinite(freeMs) && now < freeMs
  const hasActivePartial = partialMs !== null && Number.isFinite(partialMs) && now < partialMs
  const isExplicitNonRefundable =
    booking.cancellationPolicy === 'NON_REFUNDABLE'
    || (Boolean(booking.cancellationPolicy) && !hasActiveFree && !hasActivePartial)
  const isSameDayNonRefundable = isSameDay && !hasActiveFree && !hasActivePartial
  const showNonRefundableWarning = pending && activeHold && (isExplicitNonRefundable || isSameDayNonRefundable)
  const rows = [
    ['Lưu trú', stay],
    ['Giờ nhận / trả phòng', `Nhận từ ${checkInHhmm} · Trả trước ${checkOutHhmm}`],
    ['Hạng phòng', roomNames],
    ['Số khách', guestCount],
    ['Người đặt', [booking.booker.fullName, booking.booker.phone].filter(Boolean).join(' · ')],
    ['Người nhận phòng', [booking.guest.fullName, booking.guest.phone].filter(Boolean).join(' · ')],
    ['Email nhận phòng', booking.guest.email],
    ['Hạn thanh toán', pending && booking.expiresAt ? dateTime.format(new Date(booking.expiresAt)) : null],
  ]

  function handleCancelled() {
    setHoldResolved(true)
    void client.invalidateQueries({ queryKey: ['bookings'] })
    void query.refetch()
  }

  return <div className="pending-pay">
    <PendingLeaveBlocker active={activeHold && !cancelOpen} bookingId={booking.id} onCancelled={handleCancelled} />
    <Link to="/my-bookings" className="pending-pay-back">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16" aria-hidden="true"><path d="M19 12H5m7 7-7-7 7-7" /></svg>
      Đặt phòng của tôi
    </Link>
    <header className="pending-pay-heading">
      <h1>{pending ? 'Hoàn tất thanh toán' : `Đơn đặt phòng ${booking.bookingCode}`}</h1>
      {pending && <p className="pending-pay-subtitle">Đơn đã được tạo lúc {dateTime.format(new Date(booking.createdAt))}. Hoàn tất thanh toán để giữ phòng.</p>}
      <div className="pending-pay-meta">
        <span className="pending-pay-badge" data-status={booking.status}>{status}</span>
        <span className="pending-pay-code">Mã đơn <strong>{booking.bookingCode}</strong></span>
      </div>
      {pending && (
        <ol className="pending-pay-steps" aria-label="Các bước đặt phòng">
          <li className="is-done"><span aria-hidden="true">✓</span>Chọn phòng</li>
          <li className="is-done"><span aria-hidden="true">✓</span>Thông tin</li>
          <li aria-current="step"><span aria-hidden="true">3</span>Thanh toán</li>
        </ol>
      )}
    </header>
    <div className="pending-pay-grid">
      <div className="pending-pay-main">
        <section className="pending-pay-stay" aria-label="Tóm tắt kỳ lưu trú">
          {coverUrl && coverUrl !== failedCover &&
            <img src={coverUrl} alt="" width="96" height="96" onError={() => setFailedCover(coverUrl)} />}
          <div><h2>{roomNames}</h2><p>{stay}</p><p>{guestCount}</p></div>
        </section>
        <section>
          <h2>Thông tin đơn đặt phòng</h2>
          <dl className="pending-pay-info">
            {rows.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>
      </div>
      {pending ? <div className="pending-pay-side">
        {showNonRefundableWarning && (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            title={isSameDay ? 'Đơn đặt trong ngày — Không hoàn tiền (0%)' : 'Lưu ý: Đơn không hoàn tiền sau khi thanh toán'}
            description={`Nếu hủy sau khi thanh toán hoặc không đến nhận phòng (No-show), bạn sẽ được hoàn 0 ₫. Vui lòng kiểm tra kỹ ngày lưu trú và giờ nhận phòng (từ ${checkInHhmm}), trả phòng (trước ${checkOutHhmm}) trước khi thanh toán.`}
          />
        )}
        <PendingVnpayPayment
          bookingId={booking.id}
          expiresAt={booking.expiresAt}
          amount={booking.totalAmount}
          currency={booking.currency}
          roomAmount={booking.roomSubtotalAmount}
          surcharge={booking.surchargeAmount}
          discount={booking.discountAmount}
          onHoldResolved={handleHoldResolved}
          footerAction={activeHold ? (
            <button type="button" className="pending-pay-cancel" onClick={() => setCancelOpen(true)}>
              Hủy đặt phòng
            </button>
          ) : undefined}
        />
      </div> : <aside className="pending-pay-card" aria-label="Tóm tắt đơn">
        <dl className="pending-pay-cost"><div className="pending-pay-total"><dt>Tổng tiền đơn</dt>
          <dd>{checkoutMoney(booking.totalAmount, booking.currency)}</dd></div></dl>
        {booking.status === 'CONFIRMED' && (
          <div className="pending-pay-qr">
            <strong>Phiếu nhận phòng tại quầy</strong>
            <div className="pending-pay-qr-frame" aria-label="Mã QR nhận phòng">
              <QRCode value={booking.bookingCode} size={120} type="svg" bordered={false} />
            </div>
            <p>Xuất trình mã QR hoặc mã đơn tại quầy lễ tân khi nhận phòng.</p>
          </div>
        )}
        <Link to="/my-bookings" className="pending-pay-primary">Xem đơn đặt phòng của tôi</Link>
      </aside>}
    </div>
    {cancelOpen && <CancellationDialog bookingId={booking.id} hotelId={booking.hotelId} onClose={() => setCancelOpen(false)} onCancelled={handleCancelled} />}
  </div>
}

function PendingLeaveBlocker({ active, bookingId, onCancelled }: { active: boolean; bookingId: string; onCancelled: () => void }) {
  const inDataRouter = Boolean(useContext(UNSAFE_DataRouterContext))
  if (!inDataRouter) return null
  return <DataRouterLeaveBlocker active={active} bookingId={bookingId} onCancelled={onCancelled} />
}

function DataRouterLeaveBlocker({ active, bookingId, onCancelled }: { active: boolean; bookingId: string; onCancelled: () => void }) {
  const blocker = useBlocker(active)
  const [leaving, setLeaving] = useState(false)
  const [leaveError, setLeaveError] = useState<unknown>(null)

  async function leaveAndCancel() {
    if (leaving) return
    setLeaving(true)
    setLeaveError(null)
    try {
      await cancelCustomerBooking(bookingId)
      blocker.proceed?.()
      onCancelled()
    } catch (error) {
      setLeaveError(error)
    } finally {
      setLeaving(false)
    }
  }

  if (blocker.state !== 'blocked') return null
  return (
    <Modal
      open
      title="Rời khỏi trang thanh toán?"
      onCancel={() => { if (!leaving) { setLeaveError(null); blocker.reset?.() } }}
      closable={!leaving}
      mask={{ closable: false }}
      footer={
        <>
          <Button disabled={leaving} onClick={() => { setLeaveError(null); blocker.reset?.() }}>
            Ở lại thanh toán
          </Button>
          <Button danger type="primary" loading={leaving} onClick={() => void leaveAndCancel()}>
            Rời trang &amp; Hủy giữ phòng
          </Button>
        </>
      }
    >
      <p>Đơn đặt phòng đang giữ chỗ thanh toán. Nếu rời khỏi màn hình này, hệ thống sẽ hủy giữ phòng để nhả phòng trống.</p>
      {Boolean(leaveError) && <Alert type="error" showIcon title="Chưa hủy được giữ phòng" description={errorMessage(leaveError)} />}
    </Modal>
  )
}
