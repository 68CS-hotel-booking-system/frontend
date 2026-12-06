import '@/shared/styles/admin-overview.css'
import type { CSSProperties, ComponentType } from 'react'
import { Link } from 'react-router'
import { Button, Tag } from 'antd'
import {
  ArrowRightOutlined,
  AuditOutlined,
  CalendarOutlined,
  CloudServerOutlined,
  ExclamationCircleOutlined,
  FileProtectOutlined,
  MessageOutlined,
  ReloadOutlined,
  ShopOutlined,
  TagOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons'
import { UserAvatar, useCurrentUser } from '@/features/auth'
import { useManagedComplaints } from '@/features/complaints'
import { contractSalesLabels, isContractEndingSoon, useFinanceDashboard } from '@/features/finance'
import { reviewDate, useAdminReviewRequests } from '@/features/hotel-review-requests'
import { useBackendHealth } from '@/features/system-status'
import { formatRoleLabel } from '@/shared/lib/format'

interface QuickNavTile {
  key: string
  to: string
  title: string
  description: string
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>
}

const ADMIN_QUICK_TILES: QuickNavTile[] = [
  {
    key: 'review-requests',
    to: '/admin/hotel-review-requests',
    title: 'Xét duyệt khách sạn',
    description: 'Kiểm tra hồ sơ cơ sở lưu trú mới và phê duyệt mở bán.',
    icon: AuditOutlined,
  },
  {
    key: 'users',
    to: '/admin/users',
    title: 'Người dùng & Phân quyền',
    description: 'Quản lý tài khoản, khóa/mở khóa và phân quyền hệ thống.',
    icon: TeamOutlined,
  },
  {
    key: 'hotels',
    to: '/hotels',
    title: 'Khách sạn',
    description: 'Theo dõi danh sách cơ sở lưu trú và trạng thái kinh doanh.',
    icon: ShopOutlined,
  },
  {
    key: 'complaints',
    to: '/complaints',
    title: 'Khiếu nại',
    description: 'Tiếp nhận phản ánh, kiểm tra bằng chứng và xử lý hỗ trợ.',
    icon: MessageOutlined,
  },
]

const PARTNER_QUICK_TILES: QuickNavTile[] = [
  {
    key: 'hotels',
    to: '/hotels',
    title: 'Khách sạn',
    description: 'Cập nhật thông tin cơ sở, hạng phòng, giá bán và chính sách hủy.',
    icon: ShopOutlined,
  },
  {
    key: 'bookings',
    to: '/bookings',
    title: 'Đặt phòng',
    description: 'Xếp phòng, nhận/trả phòng, khách đến muộn và khách không đến.',
    icon: CalendarOutlined,
  },
  {
    key: 'vouchers',
    to: '/vouchers',
    title: 'Voucher & Ưu đãi',
    description: 'Thiết lập mã giảm giá, điều kiện áp dụng và hạn mức sử dụng.',
    icon: TagOutlined,
  },
  {
    key: 'complaints',
    to: '/complaints',
    title: 'Khiếu nại',
    description: 'Tiếp nhận phản ánh từ khách lưu trú và cập nhật tiến độ xử lý.',
    icon: MessageOutlined,
  },
]

const money = (value: number) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value)

export function AdminOverviewPage() {
  const { currentUser, isChecking, isAdmin } = useCurrentUser()
  const health = useBackendHealth(60)
  const finance = useFinanceDashboard()
  const pendingReviews = useAdminReviewRequests(
    { status: 'PENDING', page: 0, size: 4 },
    Boolean(currentUser && isAdmin),
  )
  const openComplaints = useManagedComplaints(currentUser?.id ?? '', {
    page: 0,
    size: 4,
    status: 'OPEN',
    keyword: '',
  })

  const userFullName =
    currentUser?.fullName || (currentUser?.email ? currentUser.email.split('@')[0] : 'Tài khoản')
  const userEmail = currentUser?.email || ''
  const userRoles =
    currentUser?.roles && currentUser.roles.length > 0 ? currentUser.roles : []
  const userInitials =
    userFullName
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .slice(-2)
      .join('')
      .toUpperCase() || 'SH'

  const sessionStatus = isChecking
    ? { label: 'Đang kiểm tra', tone: 'neutral' as const }
    : currentUser
      ? { label: 'Đang hoạt động', tone: 'live' as const }
      : { label: 'Chưa xác định', tone: 'warning' as const }

  const healthStatus = health.isPending
    ? { label: 'Đang kiểm tra...', tone: 'neutral' as const }
    : health.isError
      ? { label: 'Mất kết nối', tone: 'danger' as const }
      : health.data?.status === 'UP'
        ? { label: 'Đang hoạt động', tone: 'live' as const }
        : { label: health.data?.status ?? 'Không xác định', tone: 'neutral' as const }

  const financeData = finance.query.data
  const hotels = financeData?.hotels ?? []
  const openHotelsCount = hotels.filter((hotel) => hotel.acceptingBookings).length
  const pausedHotelsCount = hotels.length - openHotelsCount
  const contractAttentionHotels = hotels.filter(
    (hotel) =>
      hotel.contractStatus !== 'EFFECTIVE' ||
      isContractEndingSoon(hotel.endsAt, finance.query.dataUpdatedAt) ||
      !hotel.acceptingBookings,
  )

  const pendingReviewItems = pendingReviews.data?.content ?? []
  const pendingReviewTotal = pendingReviews.data?.totalElements ?? 0
  const openComplaintItems = openComplaints.data?.content ?? []
  const openComplaintTotal = openComplaints.data?.totalElements ?? 0

  const missingCommissionCount = financeData?.missingCommissionCount ?? 0
  const pendingRefundAmount = financeData?.pendingRefundAmount ?? 0

  const totalActionItems =
    (isAdmin ? pendingReviewTotal : contractAttentionHotels.length) +
    openComplaintTotal +
    (missingCommissionCount > 0 ? 1 : 0) +
    (pendingRefundAmount > 0 ? 1 : 0)

  const hasOperationalQueue =
    (isAdmin && pendingReviewItems.length > 0) ||
    openComplaintItems.length > 0 ||
    missingCommissionCount > 0 ||
    pendingRefundAmount > 0 ||
    (!isAdmin && contractAttentionHotels.length > 0)

  const queueStillLoading =
    (isAdmin && pendingReviews.isPending) || openComplaints.isPending || finance.query.isPending

  const quickTiles = isAdmin ? ADMIN_QUICK_TILES : PARTNER_QUICK_TILES

  return (
    <div className="admin-overview-page flex flex-col gap-6 w-full max-w-6xl mx-auto">
      {/* 1. Command Header */}
      <div
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-admin-border dash-enter"
        style={{ '--dash-delay': '0ms' } as CSSProperties}
      >
        <div>
          <h1 id="dashboardTitle" tabIndex={-1} className="overview-page-title">
            Tổng quan
          </h1>
          <p className="text-[14.5px] text-admin-muted mt-1.5 mb-0 max-w-[68ch] leading-relaxed">
            Theo dõi nhu cầu, doanh thu và vận hành StayHub trong một màn hình.
          </p>
        </div>

        <Link
          to={isAdmin ? '/admin/users' : '/hotels'}
          className="console-primary-btn shrink-0 self-start sm:self-auto"
        >
          {isAdmin ? (
            <UserAddOutlined className="text-sm" aria-hidden="true" />
          ) : (
            <ShopOutlined className="text-sm" aria-hidden="true" />
          )}
          <span className="font-semibold">
            {isAdmin ? 'Quản lý tài khoản' : 'Quản lý khách sạn'}
          </span>
        </Link>
      </div>

      {/* 2. Operational Pulse Strip (compact live workload counters; full finance charts/tables live on /finance) */}
      <section
        aria-label="Chỉ số điều hành hiện tại"
        className="console-card overflow-hidden dash-enter"
        style={{ '--dash-delay': '40ms' } as CSSProperties}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-admin-border">
          <Link to="/hotels" className="overview-pulse-cell">
            <span className="text-xs font-medium text-admin-muted">Cơ sở đang mở bán</span>
            <strong className="text-2xl font-bold tabular-nums text-admin-ink mt-1.5">
              {financeData ? `${openHotelsCount}/${hotels.length}` : '—'}
            </strong>
            <span className="text-xs text-admin-muted mt-1">
              {financeData
                ? pausedHotelsCount > 0
                  ? `${pausedHotelsCount} cơ sở tạm ngừng bán`
                  : 'Tất cả đang nhận đặt phòng'
                : 'Đang đồng bộ danh mục'}
            </span>
          </Link>

          {isAdmin ? (
            <Link to="/admin/hotel-review-requests" className="overview-pulse-cell">
              <span className="text-xs font-medium text-admin-muted">Hồ sơ chờ duyệt</span>
              <strong
                className={`text-2xl font-bold tabular-nums mt-1.5 ${
                  pendingReviewTotal > 0 ? 'text-admin-warning-ink' : 'text-admin-ink'
                }`}
              >
                {pendingReviews.data ? pendingReviewTotal : '—'}
              </strong>
              <span className="text-xs text-admin-teal font-medium mt-1 inline-flex items-center gap-1">
                <span>{pendingReviewTotal > 0 ? 'Cần phê duyệt mở bán' : 'Hàng đợi xét duyệt'}</span>
                <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
              </span>
            </Link>
          ) : (
            <Link to="/contracts" className="overview-pulse-cell">
              <span className="text-xs font-medium text-admin-muted">Hợp đồng cần chú ý</span>
              <strong
                className={`text-2xl font-bold tabular-nums mt-1.5 ${
                  contractAttentionHotels.length > 0 ? 'text-admin-warning-ink' : 'text-admin-ink'
                }`}
              >
                {financeData ? contractAttentionHotels.length : '—'}
              </strong>
              <span className="text-xs text-admin-teal font-medium mt-1 inline-flex items-center gap-1">
                <span>
                  {contractAttentionHotels.length > 0
                    ? 'Hết hạn, ngừng bán hoặc sắp gia hạn'
                    : 'Hợp đồng đang ổn định'}
                </span>
                <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
              </span>
            </Link>
          )}

          <Link to="/complaints" className="overview-pulse-cell">
            <span className="text-xs font-medium text-admin-muted">Khiếu nại đang mở</span>
            <strong
              className={`text-2xl font-bold tabular-nums mt-1.5 ${
                openComplaintTotal > 0 ? 'text-admin-warning-ink' : 'text-admin-ink'
              }`}
            >
              {openComplaints.data ? openComplaintTotal : '—'}
            </strong>
            <span className="text-xs text-admin-teal font-medium mt-1 inline-flex items-center gap-1">
              <span>{openComplaintTotal > 0 ? 'Cần phản hồi khách' : 'Không có tồn đọng'}</span>
              <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
            </span>
          </Link>

          <Link to="/finance" className="overview-pulse-cell">
            <span className="text-xs font-medium text-admin-muted">Doanh thu &amp; hoa hồng</span>
            <strong className="text-2xl font-bold tabular-nums text-admin-teal-dark mt-1.5 break-words">
              {financeData
                ? money(isAdmin ? financeData.platformAmount : financeData.ownerAmount)
                : '—'}
            </strong>
            <span className="text-xs text-admin-teal font-medium mt-1 inline-flex items-center gap-1">
              <span>
                {financeData ? `${financeData.bookingCount} đơn · Mở bảng tài chính` : 'Xem đối soát tài chính'}
              </span>
              <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
            </span>
          </Link>
        </div>
      </section>

      {/* 3. Main Operational Grid: Left Work Queue + Portfolio / Right Tools & Status Rail */}
      <div
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start dash-enter"
        style={{ '--dash-delay': '80ms' } as CSSProperties}
      >
        {/* Left: Live Operational Queues */}
        <div className="lg:col-span-8 flex flex-col gap-5 min-w-0">
          {/* Action Queue */}
          <section className="console-card p-5 sm:p-6 min-w-0" aria-labelledby="action-queue-heading">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-admin-border">
              <div className="flex items-center gap-2.5">
                <h2 id="action-queue-heading" className="overview-section-title">
                  Cần xử lý ngay
                </h2>
                {totalActionItems > 0 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-admin-warning-soft text-admin-warning-ink border border-admin-warning-border tabular-nums">
                    {totalActionItems}
                  </span>
                )}
              </div>
              <span className="text-xs text-admin-muted">
                {isAdmin ? 'Hồ sơ mở bán, khiếu nại & cảnh báo đối soát' : 'Khiếu nại mở, hợp đồng & cảnh báo vận hành'}
              </span>
            </div>

            {queueStillLoading && !hasOperationalQueue ? (
              <p className="text-xs text-admin-muted py-5 m-0">Đang kiểm tra hàng đợi vận hành...</p>
            ) : !hasOperationalQueue ? (
              <div className="py-6 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-admin-muted m-0">
                  Hiện không có hồ sơ chờ duyệt, khiếu nại mở hay cảnh báo tồn đọng.
                </p>
                <Link
                  to={isAdmin ? '/hotels' : '/bookings'}
                  className="overview-inline-link text-xs inline-flex items-center gap-1"
                >
                  <span>{isAdmin ? 'Xem danh sách khách sạn' : 'Xem danh sách đặt phòng'}</span>
                  <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
                </Link>
              </div>
            ) : (
              <ul className="list-none m-0 p-0 divide-y divide-admin-border">
                {isAdmin &&
                  pendingReviewItems.map((request) => (
                    <li key={`review-${request.id}`} className="overview-queue-row">
                      <div className="w-full min-w-0 flex-1 flex items-start gap-3">
                        <span className="overview-queue-icon bg-admin-warning-soft text-admin-warning-ink border-admin-warning-border">
                          <AuditOutlined aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Tag color="orange" className="!m-0">
                              Chờ duyệt mở bán
                            </Tag>
                            <span className="text-sm font-semibold text-admin-ink break-words">
                              {request.hotelName}
                            </span>
                          </div>
                          <p className="text-xs text-admin-muted mt-1 mb-0">
                            Gửi lúc {reviewDate(request.submittedAt)}
                          </p>
                        </div>
                      </div>
                      <Link
                        to="/admin/hotel-review-requests"
                        className="overview-inline-link text-xs shrink-0 inline-flex items-center gap-1"
                      >
                        <span>Xét duyệt</span>
                        <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
                      </Link>
                    </li>
                  ))}

                {openComplaintItems.map((item) => (
                  <li key={`complaint-${item.complaint.id}`} className="overview-queue-row">
                    <div className="w-full min-w-0 flex-1 flex items-start gap-3">
                      <span className="overview-queue-icon bg-admin-teal-tint text-admin-teal border-admin-teal-border">
                        <MessageOutlined aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Tag color="gold" className="!m-0">
                            Khiếu nại mới
                          </Tag>
                          <span className="text-sm font-semibold text-admin-ink break-words">
                            {item.hotelName}
                          </span>
                          <span className="font-mono text-xs text-admin-muted">{item.bookingCode}</span>
                        </div>
                        <p className="text-xs text-admin-muted mt-1 mb-0 line-clamp-2 break-words">
                          Khách hàng: {item.bookerName} · {item.complaint.content}
                        </p>
                      </div>
                    </div>
                    <Link
                      to="/complaints"
                      className="overview-inline-link text-xs shrink-0 inline-flex items-center gap-1"
                    >
                      <span>Xử lý</span>
                      <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
                    </Link>
                  </li>
                ))}

                {!isAdmin &&
                  contractAttentionHotels.slice(0, 3).map((hotel) => (
                    <li key={`contract-warn-${hotel.hotelId}`} className="overview-queue-row">
                      <div className="w-full min-w-0 flex-1 flex items-start gap-3">
                        <span className="overview-queue-icon bg-admin-warning-soft text-admin-warning-ink border-admin-warning-border">
                          <FileProtectOutlined aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Tag color="orange" className="!m-0">
                              {contractSalesLabels[hotel.contractStatus] ?? hotel.contractStatus}
                            </Tag>
                            <span className="text-sm font-semibold text-admin-ink break-words">
                              {hotel.hotelName}
                            </span>
                          </div>
                          <p className="text-xs text-admin-muted mt-1 mb-0">
                            {hotel.acceptingBookings ? 'Hợp đồng cần kiểm tra hiệu lực' : 'Cơ sở đang tạm ngừng mở bán'}
                          </p>
                        </div>
                      </div>
                      <Link
                        to={`/contracts?hotelId=${hotel.hotelId}`}
                        className="overview-inline-link text-xs shrink-0 inline-flex items-center gap-1"
                      >
                        <span>Kiểm tra</span>
                        <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
                      </Link>
                    </li>
                  ))}

                {missingCommissionCount > 0 && (
                  <li key="missing-commission" className="overview-queue-row">
                    <div className="w-full min-w-0 flex-1 flex items-start gap-3">
                      <span className="overview-queue-icon bg-admin-warning-soft text-admin-warning-ink border-admin-warning-border">
                        <ExclamationCircleOutlined aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="text-sm font-semibold text-admin-ink block">
                          {missingCommissionCount} đơn hoàn thành chưa có dữ liệu hoa hồng
                        </span>
                        <p className="text-xs text-admin-muted mt-0.5 mb-0">
                          Cần kiểm tra hợp đồng hiệu lực tại thời điểm phát sinh đơn.
                        </p>
                      </div>
                    </div>
                    <Link
                      to="/finance"
                      className="overview-inline-link text-xs shrink-0 inline-flex items-center gap-1"
                    >
                      <span>Đối soát</span>
                      <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
                    </Link>
                  </li>
                )}

                {pendingRefundAmount > 0 && (
                  <li key="pending-refund" className="overview-queue-row">
                    <div className="w-full min-w-0 flex-1 flex items-start gap-3">
                      <span className="overview-queue-icon bg-admin-warning-soft text-admin-warning-ink border-admin-warning-border">
                        <ExclamationCircleOutlined aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="text-sm font-semibold text-admin-ink block">
                          Đang có {money(pendingRefundAmount)} chờ xử lý hoàn tiền
                        </span>
                        <p className="text-xs text-admin-muted mt-0.5 mb-0">
                          Theo dõi trạng thái giao dịch hoàn trả cho khách hàng.
                        </p>
                      </div>
                    </div>
                    <Link
                      to="/refunds"
                      className="overview-inline-link text-xs shrink-0 inline-flex items-center gap-1"
                    >
                      <span>Xem hoàn tiền</span>
                      <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
                    </Link>
                  </li>
                )}
              </ul>
            )}
          </section>

          {/* Hotel Portfolio Sales Status */}
          <section className="console-card p-5 sm:p-6 min-w-0" aria-labelledby="portfolio-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3.5 border-b border-admin-border">
              <div>
                <h2 id="portfolio-heading" className="overview-section-title">
                  Tình trạng mở bán theo cơ sở
                </h2>
                <p className="text-xs text-admin-muted mt-1 mb-0">
                  {financeData
                    ? `${openHotelsCount} đang mở bán · ${pausedHotelsCount} tạm ngừng trong ${hotels.length} cơ sở`
                    : 'Trạng thái hợp đồng và mở bán hiện hành'}
                </p>
              </div>
              <Link
                to="/hotels"
                className="overview-inline-link text-xs inline-flex items-center gap-1"
              >
                <span>Quản lý khách sạn</span>
                <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
              </Link>
            </div>

            {finance.query.isPending && !financeData ? (
              <p className="text-xs text-admin-muted py-5 m-0">Đang tải danh sách cơ sở lưu trú...</p>
            ) : hotels.length === 0 ? (
              <p className="text-sm text-admin-muted py-5 m-0">
                Chưa có cơ sở lưu trú trong phạm vi theo dõi.
              </p>
            ) : (
              <ul className="list-none m-0 p-0 divide-y divide-admin-border">
                {hotels.slice(0, 6).map((hotel) => {
                  const endingSoon =
                    hotel.contractStatus === 'EFFECTIVE' &&
                    isContractEndingSoon(hotel.endsAt, finance.query.dataUpdatedAt)
                  return (
                    <li key={hotel.hotelId} className="overview-hotel-row">
                      <div className="w-full min-w-0 flex-1">
                        <Link
                          to={`/hotels/${hotel.hotelId}`}
                          className="text-sm font-semibold text-admin-ink hover:text-admin-teal no-underline block break-words"
                        >
                          {hotel.hotelName}
                        </Link>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <Tag color={hotel.contractStatus === 'EFFECTIVE' ? 'green' : 'orange'} className="!m-0">
                            {contractSalesLabels[hotel.contractStatus] ?? hotel.contractStatus}
                          </Tag>
                          {endingSoon && (
                            <Tag color="orange" className="!m-0">
                              Sắp hết hạn
                            </Tag>
                          )}
                          {hotel.endsAt && (
                            <span className="text-[11px] text-admin-muted tabular-nums">
                              Đến {new Date(hotel.endsAt).toLocaleDateString('vi-VN')}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            hotel.acceptingBookings ? 'text-admin-success' : 'text-admin-warning-ink'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              hotel.acceptingBookings ? 'bg-admin-success' : 'bg-admin-warning-ink'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{hotel.acceptingBookings ? 'Đang mở bán' : 'Đã ngừng bán'}</span>
                        </span>
                        <Link
                          to={`/contracts?hotelId=${hotel.hotelId}`}
                          className="overview-inline-link text-xs"
                        >
                          Hợp đồng
                        </Link>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Right: Quick Navigation + Session & Role Rail */}
        <aside className="lg:col-span-4 flex flex-col gap-5" aria-label="Điều hướng và trạng thái hệ thống">
          {/* Quick Navigation */}
          <section className="console-card p-5 flex flex-col gap-3.5" aria-labelledby="quick-access-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-admin-border">
              <h2 id="quick-access-heading" className="overview-section-title">
                Điều hướng nhanh
              </h2>
              <span className="text-xs text-admin-muted">
                {isAdmin ? 'Quản trị nền tảng' : 'Vận hành đối tác'}
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {quickTiles.map((tile) => {
                const IconComponent = tile.icon
                return (
                  <Link key={tile.key} to={tile.to} className="overview-action-link">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-[9px] bg-admin-teal-tint border border-admin-teal-border text-admin-teal flex items-center justify-center text-sm shrink-0 mt-0.5">
                        <IconComponent aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="overview-card-title">{tile.title}</h3>
                        <p className="text-xs text-admin-muted mt-0.5 mb-0 leading-relaxed">
                          {tile.description}
                        </p>
                      </div>
                    </div>
                    <ArrowRightOutlined
                      aria-hidden="true"
                      className="overview-action-arrow text-xs text-admin-muted shrink-0 mt-1 transition-transform duration-150"
                    />
                  </Link>
                )
              })}
            </div>

            <nav
              aria-label="Liên kết tài chính và khách hàng"
              className="pt-3 border-t border-admin-border flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs"
            >
              <Link to="/refunds" className="overview-inline-link min-h-[28px] inline-flex items-center">
                Hoàn tiền
              </Link>
              <Link to="/contracts" className="overview-inline-link min-h-[28px] inline-flex items-center">
                Hợp đồng hoa hồng
              </Link>
              <Link to="/customers" className="overview-inline-link min-h-[28px] inline-flex items-center">
                Khách hàng
              </Link>
            </nav>
          </section>

          {/* Session Account Card */}
          <section className="console-card p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-3">
                <h2 className="overview-section-title">Phiên làm việc</h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    sessionStatus.tone === 'live'
                      ? 'bg-admin-success-soft text-admin-success border-admin-success-border'
                      : sessionStatus.tone === 'warning'
                        ? 'bg-admin-warning-soft text-admin-warning-ink border-admin-warning-border'
                        : 'bg-admin-surface-soft text-admin-muted border-admin-border'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      sessionStatus.tone === 'live'
                        ? 'bg-admin-success status-dot-live'
                        : sessionStatus.tone === 'warning'
                          ? 'bg-admin-warning-ink'
                          : 'bg-admin-muted'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{sessionStatus.label}</span>
                </span>
              </div>

              <div className="flex items-center gap-3.5 mt-3.5 min-w-0">
                <div className="w-11 h-11 rounded-full overflow-hidden bg-admin-teal text-white flex items-center justify-center text-sm font-bold shrink-0">
                  {currentUser?.id ? (
                    <UserAvatar
                      userId={currentUser.id}
                      name={userFullName}
                      fallback={userInitials}
                      size={44}
                      loading="eager"
                    />
                  ) : (
                    userInitials
                  )}
                </div>
                <div className="flex flex-col min-w-0">
                  <h3 className="overview-card-title truncate">
                    {isChecking ? 'Đang kiểm tra...' : userFullName}
                  </h3>
                  <span className="text-xs text-admin-muted truncate mt-0.5">{userEmail}</span>
                  <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                    {userRoles.map((role) => (
                      <span
                        key={role}
                        className="px-2 py-0.5 rounded text-[10.5px] font-semibold bg-admin-teal-soft text-admin-teal-dark"
                      >
                        {formatRoleLabel(role)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-admin-border flex items-center justify-between gap-2 text-xs">
              <span className="text-admin-muted">Thông tin tài khoản</span>
              <Link
                to="/admin/profile"
                className="overview-inline-link min-h-[28px] inline-flex items-center gap-1"
              >
                <span>Xem hồ sơ</span>
                <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
              </Link>
            </div>
          </section>

          {/* Admin Infrastructure Health Card (Admin only) OR Partner Contract & Payout Card */}
          {isAdmin ? (
            <section className="console-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="overview-section-title">Trạng thái máy chủ</h2>
                  {healthStatus.tone === 'live' ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-admin-success-soft text-admin-success border border-admin-success-border">
                      <span className="w-1.5 h-1.5 rounded-full bg-admin-success status-dot-live" aria-hidden="true" />
                      <span>{healthStatus.label}</span>
                    </span>
                  ) : healthStatus.tone === 'danger' ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-admin-danger-soft text-admin-danger border border-admin-danger-border">
                      <span className="w-1.5 h-1.5 rounded-full bg-admin-danger" aria-hidden="true" />
                      <span>{healthStatus.label}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-admin-surface-soft text-admin-muted border border-admin-border">
                      <span className="w-1.5 h-1.5 rounded-full bg-admin-muted" aria-hidden="true" />
                      <span>{healthStatus.label}</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3.5 mt-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-[11px] bg-admin-teal-tint border border-admin-teal-border text-admin-teal flex items-center justify-center text-lg shrink-0">
                    <CloudServerOutlined aria-hidden="true" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <h3 className="overview-card-title truncate">Kết nối hệ thống StayHub</h3>
                    <span className="text-xs text-admin-muted mt-0.5">
                      {health.isError
                        ? 'Không nhận được phản hồi từ máy chủ.'
                        : 'Máy chủ API và dữ liệu đang phản hồi ổn định.'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-admin-border flex flex-wrap items-center justify-between gap-2 text-xs">
                <Button
                  size="small"
                  icon={<ReloadOutlined aria-hidden="true" />}
                  loading={health.isFetching}
                  onClick={() => void health.refetch()}
                  className="!rounded-lg"
                >
                  Kiểm tra lại
                </Button>
                <Link
                  to="/system-status"
                  className="overview-inline-link min-h-[28px] inline-flex items-center gap-1"
                >
                  <span>Mở trang trạng thái</span>
                  <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
                </Link>
              </div>
            </section>
          ) : (
            <section className="console-card p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-[10px] bg-admin-teal-tint border border-admin-teal-border text-admin-teal flex items-center justify-center text-base shrink-0">
                  <FileProtectOutlined aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="overview-section-title">Hợp đồng &amp; Đối soát</h2>
                  <p className="text-xs text-admin-muted mt-1 mb-0 leading-relaxed">
                    Kiểm tra hiệu lực hợp đồng hoa hồng và trạng thái hoàn tiền VNPay của cơ sở.
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-admin-border flex flex-wrap items-center justify-between gap-3 text-xs">
                <Link
                  to="/contracts"
                  className="overview-inline-link min-h-[28px] inline-flex items-center gap-1"
                >
                  <span>Xem hợp đồng</span>
                  <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
                </Link>
                <Link
                  to="/refunds"
                  className="overview-inline-link min-h-[28px] inline-flex items-center gap-1"
                >
                  <span>Theo dõi hoàn tiền</span>
                  <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
                </Link>
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
