import { Alert, Button } from 'antd'
import {
  ArrowRightOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons'
import { Link } from 'react-router'
import { useFinanceDashboard } from '../hooks/use-finance-dashboard'
import { contractSalesLabels, isContractEndingSoon } from '../model/contract-status'

export function HotelContractNotice({
  hotelId,
  hideActionLink = false,
  layout = 'inline',
}: {
  hotelId: string
  hideActionLink?: boolean
  layout?: 'inline' | 'stacked'
}) {
  const { query, canView, isAdmin } = useFinanceDashboard()
  if (!canView) return null
  if (query.isPending) return <p role="status" className="text-xs text-[#526760] m-0">Đang tải trạng thái hợp đồng…</p>
  if (query.isError) {
    return (
      <Alert
        type="warning"
        showIcon
        title="Chưa tải được trạng thái hợp đồng"
        action={
          <Button
            className="!min-h-[44px] !rounded-xl font-semibold"
            loading={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Thử lại
          </Button>
        }
      />
    )
  }
  const hotel = query.data.hotels.find((item) => item.hotelId === hotelId)
  if (!hotel) return null
  const soon = hotel.contractStatus === 'EFFECTIVE' && isContractEndingSoon(hotel.endsAt, query.dataUpdatedAt)
  const title = hotel.acceptingBookings
    ? soon
      ? 'Hợp đồng sắp hết hạn'
      : 'Hợp đồng còn hiệu lực · Đang mở bán'
    : `${contractSalesLabels[hotel.contractStatus] ?? 'Chưa xác định hợp đồng'} · Đã ngừng bán`
  const nextStep = isAdmin
    ? 'Chuẩn bị và kích hoạt hợp đồng kế tiếp để tiếp tục nhận đặt phòng.'
    : 'Liên hệ quản trị viên để cập nhật hợp đồng sau khi hai bên thống nhất gia hạn.'
  const description =
    hotel.contractStatus === 'EFFECTIVE' && !hotel.acceptingBookings
      ? 'Hợp đồng còn hiệu lực. Kiểm tra hồ sơ và trạng thái khách sạn để mở bán.'
      : hotel.acceptingBookings && !soon
        ? 'Khách sạn được nhận đặt phòng mới. Các đơn đã tạo giữ điều khoản tại thời điểm đặt.'
        : `${nextStep} Các đơn đã tạo vẫn được phục vụ theo điều kiện của đơn.`

  const isHealthy = hotel.acceptingBookings && !soon
  const isStacked = layout === 'stacked'

  return (
    <section
      role={isHealthy ? 'region' : 'alert'}
      aria-label="Trạng thái hợp đồng khách sạn"
      className="rounded-2xl border border-[#dce7e3] bg-white p-5 shadow-2xs space-y-3"
    >
      <div className={isStacked ? 'flex flex-col gap-3' : 'flex flex-col sm:flex-row sm:items-center justify-between gap-3'}>
        <div
          className={
            isHealthy
              ? 'flex items-start gap-3 min-w-0 flex-1 rounded-xl border border-[#cde9dc] bg-[#f7fbf9] p-3.5'
              : 'flex items-start gap-3 min-w-0 flex-1 rounded-xl border border-[#f2dec0] bg-[#fffdf8] p-3.5'
          }
        >
          <span
            className={
              isHealthy
                ? 'w-9 h-9 rounded-xl bg-[#eaf6f1] text-[#0f7a5f] flex items-center justify-center text-base shrink-0 mt-0.5'
                : 'w-9 h-9 rounded-xl bg-[#fef3c7] text-[#946412] flex items-center justify-center text-base shrink-0 mt-0.5'
            }
            aria-hidden="true"
          >
            {isHealthy ? <CheckCircleOutlined /> : <ExclamationCircleOutlined />}
          </span>
          <div className="min-w-0">
            <p className="m-0 text-sm font-bold text-[#12211d]">{title}</p>
            <p className="m-0 mt-1 text-xs sm:text-[13px] text-[#526760] leading-relaxed">{description}</p>
            {hotel.endsAt && (
              <p className="m-0 mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#344a44] tabular-nums">
                <ClockCircleOutlined aria-hidden="true" />
                <span>Thời điểm kết thúc: {new Date(hotel.endsAt).toLocaleString('vi-VN')}</span>
              </p>
            )}
          </div>
        </div>
        {!hideActionLink && (
          <Link
            to={`/contracts?hotelId=${hotelId}`}
            className={`hotel-ov-btn-secondary inline-flex items-center justify-center gap-1.5 min-h-[44px] text-xs font-semibold text-[#12211d] hover:text-[#0b5f53] bg-white hover:bg-[#eef8f5] border border-[#bfd3cd] hover:border-[#0b5f53] px-4 rounded-xl no-underline transition-colors ${
              isStacked ? 'w-full' : 'shrink-0 self-start sm:self-center'
            }`}
          >
            <span>{isAdmin ? 'Quản lý hợp đồng' : 'Xem hợp đồng'}</span>
            <ArrowRightOutlined className="text-xs" aria-hidden="true" />
          </Link>
        )}
      </div>
    </section>
  )
}
