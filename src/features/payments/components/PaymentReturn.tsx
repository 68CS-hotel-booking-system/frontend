import { Link, useSearchParams } from 'react-router'
import { Typography } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import { ApiError } from '@/shared/api/api-error'
import { formatCurrencyAmount } from '@/shared/lib/format'
import { PageLoading } from '@/shared/ui/PageLoading'
import { ErrorState } from '@/shared/ui/ErrorState'
import { usePayment } from '../hooks/use-payment'
import { returnReference } from '../model/return-reference'

type ReturnTone = 'success' | 'warning' | 'pending' | 'expired' | 'error'

const expiryFormatter = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
})

function ReturnIcon({ tone }: { tone: ReturnTone }) {
  if (tone === 'success') {
    return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className="pay-return-check-path" d="M20 6 9 17l-5-5" />
      </svg>
    )
  }
  if (tone === 'pending' || tone === 'expired') {
    return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    )
  }
  if (tone === 'warning') {
    return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
      </svg>
    )
  }
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </svg>
  )
}

function ReturnFallbackCard({ tone, title, description, primaryTo, primaryLabel }: {
  tone: ReturnTone
  title: string
  description: string
  primaryTo: string
  primaryLabel: string
}) {
  return (
    <article className="pay-return-card">
      <div className="pay-return-hero" role="status" aria-live="polite">
        <div className="pay-return-emblem" data-tone={tone}>
          <ReturnIcon tone={tone} />
        </div>
        <h1>{title}</h1>
        <p className="pay-return-desc">{description}</p>
      </div>
      <div className="pay-return-actions">
        <Link className="pay-return-btn-primary" to={primaryTo}>{primaryLabel}</Link>
        <div className="pay-return-secondary-row">
          <Link className="pay-return-btn-secondary" to="/account">Về tài khoản</Link>
          <Link className="pay-return-btn-secondary" to="/explore">Khám phá chỗ nghỉ</Link>
        </div>
      </div>
    </article>
  )
}

export function PaymentReturn() {
  const [params] = useSearchParams()
  const reference = returnReference(params)
  const query = usePayment(reference)

  if (!reference) {
    return (
      <ReturnFallbackCard
        tone="warning"
        title="Liên kết thanh toán không hợp lệ"
        description="Không xác định được giao dịch. Hãy kiểm tra lại liên kết thanh toán của bạn."
        primaryTo="/my-bookings"
        primaryLabel="Đặt phòng của tôi"
      />
    )
  }

  if (query.isPending) return <PageLoading />

  if (query.isError) {
    if (query.error instanceof ApiError && [403, 404].includes(query.error.status)) {
      return (
        <ReturnFallbackCard
          tone="error"
          title="Không tìm thấy giao dịch"
          description="Giao dịch không tồn tại hoặc tài khoản hiện tại không có quyền xem. Hãy đăng nhập bằng tài khoản đã thanh toán."
          primaryTo="/my-bookings"
          primaryLabel="Đặt phòng của tôi"
        />
      )
    }
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />
  }

  const payment = query.data
  const pending = payment.status === 'PENDING'
  const success = payment.status === 'SUCCEEDED'
  const confirmed = success && payment.bookingConfirmed
  const review = success && !payment.bookingConfirmed
  const expired = pending && payment.expired

  const tone: ReturnTone = confirmed ? 'success' : review ? 'warning' : expired ? 'expired' : pending ? 'pending' : 'error'
  const title = confirmed
    ? 'Thanh toán thành công'
    : review
      ? 'Đã nhận thanh toán, cần kiểm tra đặt phòng'
      : expired
        ? 'Đã hết hạn thanh toán'
        : pending
          ? 'Đang xác nhận thanh toán'
          : 'Thanh toán chưa thành công'
  const description = confirmed
    ? 'Khoản thanh toán qua VNPay đã được xác nhận. Xem trạng thái hiện tại của đơn trong mục Đặt phòng của tôi.'
    : review
      ? 'Khoản thanh toán đã được ghi nhận nhưng không xác nhận được phòng. Yêu cầu hoàn tiền đã được tạo; xem tiến trình hoàn tiền bên dưới và không thanh toán lại.'
      : expired
        ? 'Liên kết thanh toán đã hết hạn. Nếu bạn đã thanh toán, hãy kiểm tra lại trạng thái hoặc liên hệ hỗ trợ trước khi tạo đơn khác.'
        : pending
          ? 'Chúng tôi đang chờ xác nhận khoản thanh toán từ VNPay. Bạn có thể kiểm tra lại trạng thái sau vài giây.'
          : 'Chưa ghi nhận thanh toán thành công cho giao dịch này. Vui lòng kiểm tra lại trước khi thanh toán lần nữa.'
  const pillLabel = confirmed
    ? 'VNPay · Đã thanh toán'
    : review
      ? 'Cần kiểm tra hoàn tiền'
      : expired
        ? 'Đã hết hạn'
        : pending
          ? 'Đang xử lý'
          : 'Chưa thành công'

  const formattedExpiry = payment.expiresAt && !Number.isNaN(Date.parse(payment.expiresAt))
    ? expiryFormatter.format(new Date(payment.expiresAt))
    : null

  return (
    <article className="pay-return-card">
      <div className="pay-return-hero" role="status" aria-live="polite">
        <div className="pay-return-emblem" data-tone={tone}>
          <ReturnIcon tone={tone} />
        </div>
        <h1>{title}</h1>
        <p className="pay-return-desc">{description}</p>
      </div>

      <div className="pay-return-amount-band" data-tone={tone}>
        <span className="pay-return-amount-label">Số tiền thanh toán</span>
        <strong className="pay-return-amount-value">{formatCurrencyAmount(payment.amountVnd, payment.currency)}</strong>
        <span className="pay-return-pill" data-tone={tone}>{pillLabel}</span>
      </div>

      <dl className="pay-return-details">
        <div className="pay-return-detail-row">
          <dt>Phương thức</dt>
          <dd>VNPay</dd>
        </div>
        <div className="pay-return-detail-row">
          <dt>Mã giao dịch</dt>
          <dd><Typography.Text copyable className="pay-return-code">{payment.id}</Typography.Text></dd>
        </div>
        <div className="pay-return-detail-row">
          <dt>Mã đặt phòng</dt>
          <dd><Typography.Text copyable className="pay-return-code">{payment.bookingId}</Typography.Text></dd>
        </div>
        {pending && !expired && formattedExpiry && (
          <div className="pay-return-detail-row">
            <dt>Hạn thanh toán</dt>
            <dd>{formattedExpiry}</dd>
          </div>
        )}
      </dl>

      <div className="pay-return-actions">
        {confirmed && (
          <>
            <Link className="pay-return-btn-primary" to="/my-bookings">Xem đặt phòng của tôi</Link>
            <div className="pay-return-secondary-row">
              <Link className="pay-return-btn-secondary" to="/account">Về tài khoản</Link>
              <Link className="pay-return-btn-secondary" to="/explore">Khám phá chỗ nghỉ</Link>
            </div>
          </>
        )}

        {review && (
          <>
            <Link className="pay-return-btn-primary" to={`/my-refunds?bookingId=${encodeURIComponent(payment.bookingId)}`}>Theo dõi hoàn tiền</Link>
            <div className="pay-return-secondary-row">
              <Link className="pay-return-btn-secondary" to="/my-bookings">Đặt phòng của tôi</Link>
              <Link className="pay-return-btn-secondary" to="/account">Về tài khoản</Link>
            </div>
          </>
        )}

        {pending && !expired && (
          <>
            <button type="button" className="pay-return-btn-primary" disabled={query.isFetching} onClick={() => void query.refetch()}>
              <ReloadOutlined spin={query.isFetching} aria-hidden="true" />
              Kiểm tra lại trạng thái
            </button>
            <div className="pay-return-secondary-row">
              <Link className="pay-return-btn-secondary" to="/my-bookings">Đặt phòng của tôi</Link>
              <Link className="pay-return-btn-secondary" to="/account">Về tài khoản</Link>
            </div>
          </>
        )}

        {(expired || payment.status === 'FAILED') && (
          <>
            <Link className="pay-return-btn-primary" to="/my-bookings">Đặt phòng của tôi</Link>
            <div className="pay-return-secondary-row">
              <button type="button" className="pay-return-btn-secondary" disabled={query.isFetching} onClick={() => void query.refetch()}>
                <ReloadOutlined spin={query.isFetching} aria-hidden="true" />
                Kiểm tra lại
              </button>
              <Link className="pay-return-btn-secondary" to="/account">Về tài khoản</Link>
            </div>
          </>
        )}

        {(confirmed || review) && (
          <button type="button" className="pay-return-refresh" disabled={query.isFetching} onClick={() => void query.refetch()}>
            <ReloadOutlined spin={query.isFetching} aria-hidden="true" />
            Cập nhật trạng thái
          </button>
        )}
      </div>
    </article>
  )
}
