import { useEffect } from 'react'
import { App, Alert, Button, ConfigProvider, Modal } from 'antd'
import { ExportOutlined } from '@ant-design/icons'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSessionIdentity } from '@/shared/hooks/use-session-identity'
import { errorMessage } from '@/shared/api/api-error'
import { cancellationPolicyLabel, formatVnDateTime } from '@/shared/lib/cancellation-policy'
import { CLIENT_THEME_COLORS, SEMANTIC_ANTD_TOKENS } from '@/shared/theme/colors'
import { PageLoading } from '@/shared/ui/PageLoading'
import { cancelCustomerBooking, getCancellationQuote } from '../api/booking-api'
import { bookingKeys, useBookingAction } from '../hooks/use-bookings'
import { buildCancellationDialogCopy } from '../model/cancellation-copy'
import { checkoutMoney } from '../model/client-checkout'
import '@/shared/styles/booking-cancellation.css'

type Props = {
  bookingId: string
  hotelId: string
  onClose: () => void
  onCancelled?: () => void
}

export function CancellationDialog({ bookingId, hotelId, onClose, onCancelled }: Props) {
  const identity = useSessionIdentity()
  const client = useQueryClient()
  const { message } = App.useApp()
  const quote = useQuery({ queryKey: ['cancellation-quote', identity, bookingId], queryFn: ({ signal }) => getCancellationQuote(bookingId, signal), retry: false, staleTime: 0 })
  const cancel = useBookingAction((body: { expectedVersion: number; expectedRefundAmount: number }) => cancelCustomerBooking(bookingId, undefined, body))
  const data = quote.data
  const copy = data ? buildCancellationDialogCopy(data) : null
  const needsReload = quote.isError || cancel.isError || (data && !data.canCancel)

  useEffect(() => {
    if (data && !data.canCancel) {
      void client.invalidateQueries({ queryKey: bookingKeys.all })
    }
  }, [client, data])

  function reloadQuote() {
    cancel.reset()
    void quote.refetch()
  }

  async function confirm() {
    if (!data?.canCancel || quote.isFetching || quote.isError || cancel.isPending || cancel.isError) return
    try {
      const result = await cancel.mutateAsync({ expectedVersion: data.expectedVersion, expectedRefundAmount: data.refundAmount })
      await Promise.all([client.invalidateQueries({ queryKey: ['refunds'] }), client.invalidateQueries({ queryKey: ['finance-dashboard'] })])
      void message.success(result.status === 'EXPIRED' ? 'Đơn đã hết hạn thanh toán.' : result.cancellation.refundAmount > 0
        ? `Đã hủy đơn. Khoản hoàn ${checkoutMoney(result.cancellation.refundAmount, result.currency)} được ghi nhận trong mục Hoàn tiền của tôi.` : 'Đã hủy đặt phòng.')
      onCancelled?.()
      onClose()
    } catch { /* Show the server error and require a fresh quote before retrying. */ }
  }
  return <ConfigProvider theme={{
    token: {
      colorPrimary: CLIENT_THEME_COLORS.primary,
      ...SEMANTIC_ANTD_TOKENS,
      colorText: CLIENT_THEME_COLORS.ink,
      colorTextSecondary: CLIENT_THEME_COLORS.meta,
      colorBorder: CLIENT_THEME_COLORS.border,
      fontFamily: "'Be Vietnam Pro', system-ui, sans-serif",
    },
    components: { Button: { borderRadius: 8 } },
  }}>
    <Modal open centered width={560} className="booking-cancellation-dialog" title="Xác nhận hủy đặt phòng"
      onCancel={() => { if (!cancel.isPending) onClose() }} closable={!cancel.isPending}
      mask={{ closable: false }}
      footer={<>
        <Button disabled={cancel.isPending} onClick={onClose}>Quay lại</Button>
        <Button danger type="primary" loading={cancel.isPending}
          disabled={!data?.canCancel || quote.isFetching || quote.isError || cancel.isError}
          onClick={() => void confirm()}>Xác nhận hủy</Button>
      </>}>
      <div className="booking-cancellation-content" aria-busy={quote.isFetching || cancel.isPending}>
        {quote.isPending ? <PageLoading /> : quote.isError ? (
          <Alert type="error" showIcon title="Chưa kiểm tra được chính sách hủy" description={errorMessage(quote.error)} />
        ) : data && copy && <>
          {copy.intro && <p className="booking-cancellation-intro" role="status">{copy.intro}</p>}
          {data.cancellationPolicy && (
            <p className="booking-cancellation-policy">Chính sách áp dụng: <strong>{cancellationPolicyLabel(data.cancellationPolicy)}</strong></p>
          )}
          <dl className="booking-cancellation-amounts">
            <div><dt>Phí hủy</dt><dd>{checkoutMoney(data.cancellationFeeAmount ?? 0, data.currency)}</dd></div>
            <div><dt>Số tiền hoàn</dt><dd>{checkoutMoney(data.refundAmount, data.currency)}
              {data.refundPercent !== undefined && <span> ({data.refundPercent}%)</span>}
            </dd></div>
          </dl>
          <dl className="booking-cancellation-deadlines">
            {data.freeCancellationUntil && (
              <div>
                <dt>{copy.freeDeadlinePassed ? 'Mốc hủy miễn phí 100%' : 'Hủy miễn phí 100%'}</dt>
                <dd className={copy.freeDeadlinePassed ? 'is-passed' : undefined}>
                  <span>Trước {formatVnDateTime(data.freeCancellationUntil)}</span>
                  {copy.freeDeadlinePassed && <span className="booking-cancellation-passed-tag">Đã qua</span>}
                </dd>
              </div>
            )}
            {data.partialRefundUntil && (
              <div>
                <dt>{copy.partialDeadlinePassed ? 'Mốc hoàn tiền một phần' : 'Hoàn tiền một phần'}</dt>
                <dd className={copy.partialDeadlinePassed ? 'is-passed' : undefined}>
                  <span>Trước {formatVnDateTime(data.partialRefundUntil)}</span>
                  {copy.partialDeadlinePassed && <span className="booking-cancellation-passed-tag">Đã qua</span>}
                </dd>
              </div>
            )}
            <div><dt>Hạn chót hủy</dt><dd>Trước {formatVnDateTime(data.cutoff)}</dd></div>
          </dl>
          <p className="booking-cancellation-note">Các mốc hoàn hủy tính lùi từ giờ nhận phòng tiêu chuẩn (14:00, giờ Việt Nam).</p>
          {copy.notice && (
            <Alert type={copy.notice.type} showIcon title={copy.notice.title} description={copy.notice.description} />
          )}
        </>}
        {cancel.isError && <Alert type="error" showIcon title="Chưa hủy được đặt phòng" description={errorMessage(cancel.error)} />}
        {needsReload && <Button className="booking-cancellation-retry" loading={quote.isFetching} disabled={cancel.isPending} onClick={reloadQuote}>Tải lại thông tin hủy</Button>}
        <a className="booking-cancellation-policy-link" href={`/stays/${encodeURIComponent(hotelId)}#stay-policies`}
          target="_blank" rel="noopener noreferrer">
          Kiểm tra lại chính sách <ExportOutlined aria-hidden="true" /><span className="booking-cancellation-sr-only"> (mở tab mới)</span>
        </a>
      </div>
    </Modal>
  </ConfigProvider>
}
