import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CalendarOutlined, CheckOutlined, CopyOutlined } from '@ant-design/icons'
import { Drawer, QRCode } from 'antd'
import { ComplaintForm } from '@/features/complaints'
import { BookingGuestReview } from '@/features/guest-reviews'
import { usePublicHotelDetailQuery } from '@/features/hotels'
import { ErrorState } from '@/shared/ui/ErrorState'
import { PageLoading } from '@/shared/ui/PageLoading'
import type { BookingDetail } from '../api/booking-api'
import { useBooking } from '../hooks/use-bookings'
import { bookingStatusLabels, formatBookingDate } from '../model/booking-display'
import { checkoutMoney } from '../model/client-checkout'
import '@/shared/styles/customer-booking-drawer.css'

const badgeTone: Record<string, string> = {
  PENDING_PAYMENT: 'warn',
  CONFIRMED: 'success',
  CHECKED_IN: 'success',
  CHECKED_OUT: 'neutral',
  CANCELLED: 'danger',
  EXPIRED: 'danger',
  NO_SHOW: 'danger',
}

const vnDateTime = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
})

function cancellationLabel(booking: BookingDetail): string {
  if (booking.cancellationPolicy === 'MODERATE') {
    return `Hoàn theo bậc (${booking.partialRefundPercent ?? 50}%)`
  }
  if (booking.cancellationPolicy === 'NON_REFUNDABLE') {
    return 'Không hoàn tiền'
  }
  return 'Linh hoạt'
}

export function CustomerBookingDetailDrawer({
  selectedId,
  onClose,
}: {
  selectedId?: string
  onClose: () => void
}) {
  const detail = useBooking(selectedId)

  return (
    <Drawer
      rootClassName="stayhub-client customer-trip-drawer"
      title="Chi tiết đặt phòng"
      open={Boolean(selectedId)}
      onClose={onClose}
      focusable={{ focusTriggerAfterClose: false }}
      size="min(620px, 100vw)"
      destroyOnHidden
      styles={{
        // The client theme paints a page background; the portal must let the list show through.
        root: { background: 'transparent' },
        wrapper: { background: '#ffffff' },
        header: { background: '#ffffff' },
        body: { background: '#ffffff' },
      }}
    >
      {detail.isPending ? (
        <PageLoading />
      ) : detail.isError ? (
        <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />
      ) : (
        detail.data && <CustomerBookingDetailContent key={detail.data.id} booking={detail.data} />
      )}
    </Drawer>
  )
}

export function CustomerBookingDetailContent({ booking }: { booking: BookingDetail }) {
  const [now, setNow] = useState(Date.now)
  const [copied, setCopied] = useState(false)
  const { hotel } = usePublicHotelDetailQuery(booking.hotelId)
  const expiresAtMs = booking.expiresAt ? Date.parse(booking.expiresAt) : Number.NaN
  const hasPendingDeadline = booking.status === 'PENDING_PAYMENT' && Number.isFinite(expiresAtMs)
  const expiredHold = hasPendingDeadline && expiresAtMs <= now

  useEffect(() => {
    if (!hasPendingDeadline || expiredHold) return
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(0, Math.min(expiresAtMs - Date.now(), 2_147_483_647)),
    )
    return () => window.clearTimeout(timer)
  }, [hasPendingDeadline, expiredHold, expiresAtMs])

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  const isCustomerCancelled = booking.status === 'CANCELLED' || booking.status === 'EXPIRED' || expiredHold
  const displayStatus = isCustomerCancelled ? 'CANCELLED' : booking.status
  const statusLabel = bookingStatusLabels[displayStatus] ?? displayStatus
  const tone = badgeTone[displayStatus] ?? 'neutral'
  const showPaymentActions = booking.status === 'PENDING_PAYMENT' && !expiredHold
  const showVoucher = booking.status === 'CONFIRMED' || booking.status === 'CHECKED_IN'
  const standardCheckIn = (booking.standardCheckInTime ?? hotel?.checkInTime ?? '14:00').slice(0, 5)
  const standardCheckOut = (booking.standardCheckOutTime ?? hotel?.checkOutTime ?? '12:00').slice(0, 5)
  const money = (value: number) => checkoutMoney(value, booking.currency)

  function copyCode() {
    void navigator.clipboard?.writeText(booking.bookingCode).catch(() => {})
    setCopied(true)
  }

  const bookerContact = [booking.booker.email, booking.booker.phone].filter(Boolean).join(' · ')
  const guestContact = [booking.guest.email, booking.guest.phone].filter(Boolean).join(' · ')

  return (
    <div className="cbd-stack">
      <section className="cbd-hero" aria-label="Tóm tắt đơn đặt phòng">
        <div className="cbd-hero-main">
          <div className="cbd-hero-meta">
            <span className={`cbd-badge cbd-badge-${tone}`}>
              <span className="cbd-dot" aria-hidden="true" />
              {statusLabel}
            </span>
            <span className="cbd-code">{booking.bookingCode}</span>
          </div>
          <p className="cbd-dates">
            <CalendarOutlined aria-hidden="true" />
            <span>
              {formatBookingDate(booking.checkIn)} → {formatBookingDate(booking.checkOut)} · {booking.nights} đêm
            </span>
          </p>
        </div>

        <div className="cbd-total">
          <span>Tổng tiền</span>
          <strong>{money(booking.totalAmount)}</strong>
        </div>

        {showPaymentActions && (
          <div className="cbd-hero-actions">
            {booking.expiresAt && (
              <p className="cbd-deadline">
                Hạn thanh toán: trước {vnDateTime.format(new Date(booking.expiresAt))}
              </p>
            )}
            <Link to={`/stays/${booking.hotelId}/booking/${booking.id}`} className="cbd-pay-cta">
              Tiếp tục thanh toán
            </Link>
          </div>
        )}
      </section>

      {showVoucher && (
        <section className="cbd-voucher" aria-labelledby="cbd-voucher-title">
          <div className="cbd-voucher-qr">
            <QRCode value={booking.bookingCode} size={112} type="svg" bordered={false} />
          </div>
          <div className="cbd-voucher-body">
            <h3 id="cbd-voucher-title">Phiếu nhận phòng tại quầy</h3>
            <p className="cbd-voucher-desc">
              Xuất trình mã QR hoặc mã đặt phòng này tại quầy lễ tân khi đến nhận phòng.
            </p>
            <div className="cbd-voucher-code-row">
              <code className="cbd-voucher-code">{booking.bookingCode}</code>
              <button type="button" className="cbd-voucher-copy" onClick={copyCode}>
                {copied ? <CheckOutlined aria-hidden="true" /> : <CopyOutlined aria-hidden="true" />}
                <span>{copied ? 'Đã sao chép' : 'Sao chép mã'}</span>
              </button>
            </div>
            {hotel && (
              <p className="cbd-voucher-hotel">
                <strong>{hotel.name}</strong> · {hotel.address}
              </p>
            )}
            <p className="cbd-voucher-times">
              Giờ nhận phòng chuẩn: <strong>{standardCheckIn}</strong> · Trả phòng: <strong>{standardCheckOut}</strong>
            </p>
          </div>
        </section>
      )}

      <section className="cbd-section" aria-labelledby="cbd-rooms-title">
        <h3 id="cbd-rooms-title">Phòng đã đặt</h3>
        <ul className="cbd-room-list">
          {booking.items.map((item) => {
            const guestsText = `${item.quantity} phòng · ${item.adults} người lớn${
              item.children > 0 ? `, ${item.children} trẻ em` : ''
            }`
            return (
              <li key={item.id} className="cbd-room-item">
                <div className="cbd-room-row">
                  <div>
                    <p className="cbd-room-name">{item.roomTypeName}</p>
                    <p className="cbd-room-sub">{guestsText}</p>
                  </div>
                  <strong className="cbd-room-amount">{money(item.subtotalAmount)}</strong>
                </div>
                {item.nightlyPrices.length > 0 && (
                  <details className="cbd-nightly">
                    <summary>Xem giá từng đêm ({item.nightlyPrices.length} đêm)</summary>
                    <ul>
                      {item.nightlyPrices.map((night) => (
                        <li key={night.stayDate}>
                          <span>{formatBookingDate(night.stayDate)}</span>
                          <span>{money(night.unitPrice)}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </li>
            )
          })}
        </ul>

        <dl className="cbd-price-summary">
          <div>
            <dt>Tiền phòng</dt>
            <dd>{money(booking.roomSubtotalAmount)}</dd>
          </div>
          {booking.surchargeAmount > 0 && (
            <div>
              <dt>Phụ thu</dt>
              <dd>{money(booking.surchargeAmount)}</dd>
            </div>
          )}
          {booking.discountAmount > 0 && (
            <div>
              <dt>Giảm giá</dt>
              <dd>−{money(booking.discountAmount)}</dd>
            </div>
          )}
          <div className="cbd-price-total">
            <dt>Tổng tiền</dt>
            <dd>{money(booking.totalAmount)}</dd>
          </div>
        </dl>
      </section>

      <section className="cbd-section" aria-labelledby="cbd-info-title">
        <h3 id="cbd-info-title">Thông tin lưu trú &amp; chính sách</h3>
        <dl className="cbd-kv-list">
          <div>
            <dt>Người đặt</dt>
            <dd>
              <strong>{booking.booker.fullName || 'Chưa có tên'}</strong>
              {bookerContact && <span>{bookerContact}</span>}
            </dd>
          </div>
          <div>
            <dt>Người nhận phòng</dt>
            <dd>
              <strong>{booking.guest.fullName || 'Chưa có tên'}</strong>
              {guestContact && <span>{guestContact}</span>}
            </dd>
          </div>
          {booking.cancellationPolicy && (
            <div>
              <dt>Chính sách hủy</dt>
              <dd>{cancellationLabel(booking)}</dd>
            </div>
          )}
          {booking.freeCancellationUntil && (
            <div>
              <dt>Hủy miễn phí 100%</dt>
              <dd>Trước {vnDateTime.format(new Date(booking.freeCancellationUntil))}</dd>
            </div>
          )}
          {booking.cancellationPolicy === 'MODERATE' && booking.partialRefundUntil && (
            <div>
              <dt>Hoàn {booking.partialRefundPercent ?? 50}%</dt>
              <dd>Trước {vnDateTime.format(new Date(booking.partialRefundUntil))}</dd>
            </div>
          )}
          {booking.status === 'CANCELLED' &&
            (booking.cancellationFeeAmount !== undefined || booking.refundAmount !== undefined) && (
              <div>
                <dt>Phí hủy &amp; Hoàn tiền</dt>
                <dd>
                  Phí hủy {money(booking.cancellationFeeAmount ?? 0)} · Hoàn tiền {money(booking.refundAmount ?? 0)}
                </dd>
              </div>
            )}
        </dl>

        {isCustomerCancelled && (
          <Link to={`/my-refunds?bookingId=${encodeURIComponent(booking.id)}`} className="cbd-refund-link">
            Theo dõi hoàn tiền
          </Link>
        )}
      </section>

      {booking.status === 'CHECKED_OUT' && (
        <section className="cbd-section" aria-label="Đánh giá kỳ nghỉ">
          <BookingGuestReview bookingId={booking.id} />
        </section>
      )}

      <section className="cbd-section cbd-support" aria-labelledby="cbd-support-title">
        <h3 id="cbd-support-title">Hỗ trợ về đơn này</h3>
        <p className="cbd-support-desc">
          Gửi khiếu nại để hệ thống tiếp nhận và theo dõi xử lý. Điều kiện gửi được kiểm tra theo trạng thái đơn.
        </p>
        <ComplaintForm bookingId={booking.id} />
      </section>
    </div>
  )
}
