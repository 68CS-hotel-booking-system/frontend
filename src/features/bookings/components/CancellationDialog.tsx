import { App, Alert, Button, Modal } from 'antd'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSessionIdentity } from '@/shared/hooks/use-session-identity'
import { errorMessage } from '@/shared/api/api-error'
import { cancellationPolicyLabel, formatVnDateTime } from '@/shared/lib/cancellation-policy'
import { PageLoading } from '@/shared/ui/PageLoading'
import { cancelCustomerBooking, getCancellationQuote } from '../api/booking-api'
import { useBookingAction } from '../hooks/use-bookings'
import { checkoutMoney } from '../model/client-checkout'

export function CancellationDialog({ bookingId, onClose, onCancelled }: { bookingId: string; onClose: () => void; onCancelled?: () => void }) {
  const identity = useSessionIdentity()
  const client = useQueryClient()
  const { message } = App.useApp()
  const quote = useQuery({ queryKey: ['cancellation-quote', identity, bookingId], queryFn: ({ signal }) => getCancellationQuote(bookingId, signal), retry: false, staleTime: 0 })
  const cancel = useBookingAction((body: { expectedVersion: number; expectedRefundAmount: number }) => cancelCustomerBooking(bookingId, undefined, body))
  async function confirm() {
    if (!quote.data?.canCancel || quote.isFetching) return
    try {
      const result = await cancel.mutateAsync({ expectedVersion: quote.data.expectedVersion, expectedRefundAmount: quote.data.refundAmount })
      await Promise.all([client.invalidateQueries({ queryKey: ['refunds'] }), client.invalidateQueries({ queryKey: ['finance-dashboard'] })])
      void message.success(result.status === 'EXPIRED' ? 'Đơn đã hết hạn thanh toán.' : result.cancellation.refundAmount > 0
        ? `Đã hủy đơn. Khoản hoàn ${checkoutMoney(result.cancellation.refundAmount, result.currency)} được ghi nhận trong mục Hoàn tiền của tôi.` : 'Đã hủy đặt phòng.')
      onCancelled?.()
      onClose()
    } catch { /* Keep the quote visible and let the customer reload it. */ }
  }
  return <Modal open title="Xác nhận hủy đặt phòng" onCancel={() => { if (!cancel.isPending) onClose() }} closable={!cancel.isPending}
    mask={{ closable: false }} footer={<><Button disabled={cancel.isPending} onClick={onClose}>Giữ đặt phòng</Button>
      <Button danger type="primary" loading={cancel.isPending} disabled={!quote.data?.canCancel || quote.isFetching || cancel.isError} onClick={() => void confirm()}>Xác nhận hủy</Button></>}>
    {quote.isPending ? <PageLoading /> : quote.isError ? <Alert type="error" title="Chưa kiểm tra được chính sách hủy" description={errorMessage(quote.error)} /> : <>
      <p>{quote.data.message}</p>
      {quote.data.cancellationPolicy && (
        <p>Chính sách áp dụng: <strong>{cancellationPolicyLabel(quote.data.cancellationPolicy)}</strong></p>
      )}
      <p>
        Phí hủy: <strong>{checkoutMoney(quote.data.cancellationFeeAmount ?? 0, quote.data.currency)}</strong> · Số tiền hoàn:{' '}
        <strong>
          {checkoutMoney(quote.data.refundAmount, quote.data.currency)}
          {quote.data.refundPercent !== undefined ? ` (${quote.data.refundPercent}%)` : ''}
        </strong>
      </p>
      {quote.data.freeCancellationUntil && (
        <p>Mốc hủy miễn phí 100%: trước {formatVnDateTime(quote.data.freeCancellationUntil)} (giờ Việt Nam).</p>
      )}
      {quote.data.partialRefundUntil && (
        <p>Mốc hoàn một phần: trước {formatVnDateTime(quote.data.partialRefundUntil)} (giờ Việt Nam).</p>
      )}
      <p>Hạn chót hủy trước nhận phòng: {new Date(quote.data.cutoff).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} (giờ Việt Nam).</p>
      {quote.data.refundAmount > 0 && (
        <p>
          Kênh hoàn: <strong>Hoàn về tài khoản/thẻ VNPay đã thanh toán ban đầu</strong>. Yêu cầu hoàn tiền được tạo ngay khi hủy để admin xử lý và bạn theo dõi trên mục Hoàn tiền của tôi.
        </p>
      )}
      {quote.data.canCancel && (quote.data.cancellationFeeAmount ?? 0) > 0 && quote.data.refundAmount === 0 && (
        <Alert
          type="warning"
          showIcon
          title="Hủy đơn không được hoàn tiền (0 ₫)"
          description="Đơn đã qua mốc hoàn tiền hoặc thuộc gói Không hoàn tiền. Nếu xác nhận hủy, phòng sẽ được giải phóng và toàn bộ số tiền đã thanh toán sẽ không được hoàn lại."
        />
      )}
    </>}
    {cancel.isError && <Alert type="error" title="Chưa hủy được đặt phòng" description={errorMessage(cancel.error)} />}
    <Button loading={quote.isFetching} disabled={cancel.isPending} onClick={() => { cancel.reset(); void quote.refetch() }}>Kiểm tra lại chính sách</Button>
  </Modal>
}
