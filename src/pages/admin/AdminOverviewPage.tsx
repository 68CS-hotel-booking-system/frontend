import '@/shared/styles/admin-overview.css'
import type { CSSProperties, ComponentType } from 'react'
import { Link } from 'react-router'
import { Button } from 'antd'
import {
  ArrowRightOutlined,
  AuditOutlined,
  CalendarOutlined,
  CloudServerOutlined,
  FileProtectOutlined,
  MessageOutlined,
  ReloadOutlined,
  ShopOutlined,
  TagOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons'
import { UserAvatar, useCurrentUser } from '@/features/auth'
import { RevenueDashboard } from '@/features/finance'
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

export function AdminOverviewPage() {
  const { currentUser, isChecking, isAdmin } = useCurrentUser()
  const health = useBackendHealth(60)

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

  const quickTiles = isAdmin ? ADMIN_QUICK_TILES : PARTNER_QUICK_TILES

  return (
    <div className="admin-overview-page flex flex-col gap-6 w-full max-w-6xl mx-auto">
      {/* 1. Page Header */}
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

      {/* 2. Executive Revenue & Hotel Sales Summary (tables stay on /finance) */}
      <div className="dash-enter" style={{ '--dash-delay': '50ms' } as CSSProperties}>
        <RevenueDashboard variant="overview" />
      </div>

      {/* 3. Secondary Band: Operational Quick Access + Session & Role Rail */}
      <div
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start dash-enter"
        style={{ '--dash-delay': '100ms' } as CSSProperties}
      >
        {/* Left: Compact Operational Quick-Access Panel */}
        <section
          className="lg:col-span-8 console-card p-5 sm:p-6 flex flex-col gap-4"
          aria-labelledby="quick-access-heading"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-admin-border">
            <h2 id="quick-access-heading" className="overview-section-title">
              Điều hướng vận hành nhanh
            </h2>
            <span className="text-xs text-admin-muted">
              {isAdmin ? 'Phân hệ quản trị nền tảng' : 'Phân hệ vận hành đối tác'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {quickTiles.map((tile) => {
              const IconComponent = tile.icon
              return (
                <Link key={tile.key} to={tile.to} className="overview-action-link">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-[10px] bg-admin-teal-tint border border-admin-teal-border text-admin-teal flex items-center justify-center text-base shrink-0 mt-0.5">
                      <IconComponent aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="overview-card-title">{tile.title}</h3>
                      <p className="text-xs text-admin-muted mt-1 mb-0 leading-relaxed">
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
            className="pt-3.5 border-t border-admin-border flex flex-wrap items-center gap-x-5 gap-y-2 text-xs"
          >
            <Link to="/finance" className="overview-inline-link min-h-[28px] inline-flex items-center">
              Doanh thu &amp; hoa hồng
            </Link>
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

        {/* Right: Session & Role-Specific Rail */}
        <aside className="lg:col-span-4 flex flex-col gap-5" aria-label="Thông tin phiên và trạng thái">
          {/* Session Account Card */}
          <section className="console-card p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-[11px] font-bold text-admin-teal uppercase tracking-wider">
                  Tài khoản phiên làm việc
                </span>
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

              <div className="flex items-center gap-3.5 mt-3 min-w-0">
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
                <div className="flex items-start justify-between gap-3">
                  <span className="text-[11px] font-bold text-admin-muted uppercase tracking-wider">
                    Trạng thái máy chủ
                  </span>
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

                <div className="flex items-center gap-3.5 mt-3 min-w-0">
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
                  <h3 className="overview-card-title">Hợp đồng &amp; Đối soát</h3>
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
