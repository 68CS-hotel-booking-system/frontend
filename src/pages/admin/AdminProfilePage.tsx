import '@/shared/styles/admin-profile.css'
import { useRef, useState, type KeyboardEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { App, Button, Skeleton } from 'antd'
import {
  ArrowRightOutlined,
  CameraOutlined,
  CheckCircleOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  ShopOutlined,
  UserOutlined,
} from '@ant-design/icons'
import {
  UserAvatar,
  useAuthAction,
  useCurrentUser,
  useUploadUserAvatar,
} from '@/features/auth'
import { HotelStatusBadge, useManagementHotelsQuery } from '@/features/hotels'
import { errorMessage } from '@/shared/api/api-error'
import { formatPhoneNumber, formatRoleLabel } from '@/shared/lib/format'
import { acceptedImageTypes, imageUploadError } from '@/shared/lib/image-upload'
import { ErrorState } from '@/shared/ui/ErrorState'
import { PageLoading } from '@/shared/ui/PageLoading'
import { PortalProfileDetailsForm } from './PortalProfileDetailsForm'
import { PortalSecuritySection } from './PortalSecuritySection'

type ProfileTabKey = 'profile' | 'security'

function getUserInitials(name: string) {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .slice(-2)
      .join('')
      .toUpperCase() || 'SH'
  )
}

function formatAccountStatusLabel(status: string | undefined) {
  switch (status?.toUpperCase()) {
    case 'ACTIVE':
      return 'Đang hoạt động'
    case 'LOCKED':
      return 'Đã khóa'
    case 'SUSPENDED':
      return 'Tạm đình chỉ'
    default:
      return status || 'Đang hoạt động'
  }
}

export function AdminProfilePage() {
  const { currentUser, isChecking, isError, error, isAdmin, isOwner, refetch } = useCurrentUser()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { message } = App.useApp()
  const logout = useAuthAction('logout')
  const avatarUpload = useUploadUserAvatar(currentUser?.id ?? '')
  const hotelsQuery = useManagementHotelsQuery({ page: 0, size: 5 })
  const photoInputRef = useRef<HTMLInputElement>(null)
  const profileTabRef = useRef<HTMLButtonElement>(null)
  const securityTabRef = useRef<HTMLButtonElement>(null)
  const [photoError, setPhotoError] = useState<string>()

  const activeTab: ProfileTabKey = searchParams.get('tab') === 'security' ? 'security' : 'profile'

  const handleTabChange = (nextTab: ProfileTabKey) => {
    setSearchParams({ tab: nextTab }, { replace: true })
  }

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    let nextTab: ProfileTabKey | null = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      nextTab = activeTab === 'profile' ? 'security' : 'profile'
    } else if (event.key === 'Home') {
      nextTab = 'profile'
    } else if (event.key === 'End') {
      nextTab = 'security'
    }

    if (!nextTab) return
    event.preventDefault()
    handleTabChange(nextTab)
    requestAnimationFrame(() => {
      ;(nextTab === 'profile' ? profileTabRef : securityTabRef).current?.focus()
    })
  }

  const handleLogout = async () => {
    if (logout.isPending) return
    try {
      await logout.mutateAsync({})
      await navigate('/admin/login', { replace: true })
    } catch (err) {
      void message.error(errorMessage(err))
    }
  }

  if (isChecking) {
    return <PageLoading />
  }

  if (isError) {
    return (
      <div className="console-card max-w-xl mx-auto my-8 p-6">
        <ErrorState error={error} onRetry={() => void refetch()} />
      </div>
    )
  }

  if (!currentUser) {
    return (
      <div className="console-card max-w-xl mx-auto my-8 p-6 text-sm text-admin-muted" role="status">
        Chưa tìm thấy thông tin tài khoản hiện tại.
      </div>
    )
  }

  const isOwnerOnly = Boolean(
    !isAdmin && (isOwner || currentUser.roles.includes('HOTEL_OWNER')),
  )
  const userFullName =
    currentUser.fullName || (currentUser.email ? currentUser.email.split('@')[0] : 'Tài khoản')
  const userInitials = getUserInitials(userFullName)
  const pageTitle = isOwnerOnly ? 'Hồ sơ chủ khách sạn' : 'Hồ sơ quản trị'
  const pageSubtitle = isOwnerOnly
    ? 'Quản lý thông tin người đại diện, bảo mật đăng nhập và theo dõi các cơ sở lưu trú bạn phụ trách.'
    : 'Quản lý thông tin tài khoản quản trị viên, mật khẩu đăng nhập và trạng thái truy cập hệ thống.'

  const managedHotels = hotelsQuery.data?.content ?? []
  const totalHotels = hotelsQuery.data?.totalElements ?? 0
  const activeHotelsCount = managedHotels.filter((hotel) => hotel.status === 'ACTIVE').length
  const pendingHotelsCount = managedHotels.filter(
    (hotel) => hotel.status === 'PENDING_APPROVAL',
  ).length
  const visibleHotels = managedHotels.slice(0, 4)

  return (
    <div className="portal-profile flex flex-col gap-6 w-full max-w-6xl mx-auto">
      {/* Page Title Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-admin-border">
        <div className="min-w-0">
          <h1
            id="portal-profile-heading"
            tabIndex={-1}
            className="portal-profile-heading outline-none"
          >
            {pageTitle}
          </h1>
          <p className="text-[14px] text-admin-muted mt-1.5 mb-0 max-w-[68ch] leading-relaxed">
            {pageSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-admin-success-soft text-admin-success border border-admin-success-border">
            <CheckCircleOutlined aria-hidden="true" />
            <span>{formatAccountStatusLabel(currentUser.status)}</span>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
              currentUser.emailVerified
                ? 'bg-admin-teal-tint text-admin-teal-dark border-admin-teal-border'
                : 'bg-admin-warning-soft text-admin-warning-ink border-admin-warning-border'
            }`}
          >
            <SafetyCertificateOutlined aria-hidden="true" />
            <span>{currentUser.emailVerified ? 'Đã xác minh email' : 'Chưa xác minh email'}</span>
          </span>
        </div>
      </div>

      {/* Main Responsive Two-Column Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-[340px_minmax(0,1fr)] gap-6 items-start">
        {/* Left Identity & Managed Hotels Rail */}
        <aside className="flex flex-col gap-5 xl:sticky xl:top-[84px]" aria-label="Tóm tắt tài khoản">
          {/* Card 1: Identity & Avatar */}
          <section className="console-card p-5 flex flex-col gap-4" aria-label="Thông tin tổng quan tài khoản">
            <div className="flex items-center gap-4 min-w-0">
              <div className="portal-profile-avatar" aria-hidden="true">
                <UserAvatar
                  userId={currentUser.id}
                  name={userFullName}
                  fallback={userInitials}
                  size={80}
                  loading="eager"
                />
              </div>
              <div className="min-w-0 flex-1 flex flex-col gap-1">
                <h2 className="portal-profile-identity-name portal-profile-wrap-anywhere">
                  {userFullName}
                </h2>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {currentUser.roles.map((role) => (
                    <span
                      key={role}
                      className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-admin-teal-soft text-admin-teal-dark"
                    >
                      {formatRoleLabel(role)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Avatar Upload Controls */}
            <div className="flex flex-col gap-2 pt-1">
              <input
                ref={photoInputRef}
                type="file"
                accept={acceptedImageTypes}
                hidden
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0]
                  event.currentTarget.value = ''
                  if (!file || avatarUpload.isPending) return
                  avatarUpload.reset()
                  const validationError = imageUploadError(file)
                  setPhotoError(validationError ?? undefined)
                  if (!validationError) {
                    avatarUpload.mutate(file)
                  }
                }}
              />
              <Button
                htmlType="button"
                icon={<CameraOutlined aria-hidden="true" />}
                loading={avatarUpload.isPending}
                onClick={() => photoInputRef.current?.click()}
                aria-describedby="portal-avatar-upload-hint"
                className="!min-h-[44px] !rounded-[10px] !font-semibold !border-admin-border-strong hover:!border-admin-teal hover:!text-admin-teal"
              >
                Đổi ảnh đại diện
              </Button>
              <p id="portal-avatar-upload-hint" className="text-[11.5px] text-admin-muted m-0">
                JPG, PNG hoặc WebP · tối đa 5 MB.
              </p>
              {(photoError || avatarUpload.isError) && (
                <p role="alert" className="text-xs font-medium text-admin-danger m-0">
                  {photoError || errorMessage(avatarUpload.error)}
                </p>
              )}
              {avatarUpload.isSuccess && (
                <p role="status" className="text-xs font-medium text-admin-success m-0">
                  Đã cập nhật ảnh đại diện.
                </p>
              )}
            </div>

            {/* Contact Quick Readout */}
            <div className="pt-3 border-t border-admin-border flex flex-col gap-2.5 text-xs">
              <div className="flex items-start gap-2.5 min-w-0">
                <MailOutlined aria-hidden="true" className="text-admin-muted mt-0.5 shrink-0" />
                <span className="text-admin-ink font-medium portal-profile-wrap-anywhere">
                  {currentUser.email}
                </span>
              </div>
              <div className="flex items-center gap-2.5 min-w-0">
                <PhoneOutlined aria-hidden="true" className="text-admin-muted shrink-0" />
                <span className="text-admin-ink font-medium tabular-data">
                  {formatPhoneNumber(currentUser.phone)}
                </span>
              </div>
            </div>

            {/* Technical Metadata Readout */}
            <dl className="m-0 pt-3 border-t border-admin-border grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
              <div>
                <dt className="text-admin-muted font-normal">Cổng truy cập</dt>
                <dd className="m-0 mt-0.5 font-semibold text-admin-ink">
                  {isOwnerOnly ? 'Partner Portal' : 'Admin Portal'}
                </dd>
              </div>
              <div>
                <dt className="text-admin-muted font-normal">Phiên bản hồ sơ</dt>
                <dd className="m-0 mt-0.5 font-semibold text-admin-ink tabular-data">
                  #v{currentUser.version}
                </dd>
              </div>
              <div>
                <dt className="text-admin-muted font-normal">Trạng thái</dt>
                <dd className="m-0 mt-0.5 font-semibold text-admin-success">
                  {formatAccountStatusLabel(currentUser.status)}
                </dd>
              </div>
              <div>
                <dt className="text-admin-muted font-normal">Xác minh email</dt>
                <dd className="m-0 mt-0.5 font-semibold text-admin-ink">
                  {currentUser.emailVerified ? 'Đã xác minh' : 'Chưa xác minh'}
                </dd>
              </div>
            </dl>
          </section>

          {/* Card 2: Managed Hotels Summary */}
          <section className="console-card p-5 flex flex-col gap-4" aria-labelledby="portal-hotels-summary-title">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-admin-teal-tint border border-admin-teal-border text-admin-teal flex items-center justify-center shrink-0">
                  <ShopOutlined aria-hidden="true" />
                </span>
                <h2 id="portal-hotels-summary-title" className="portal-profile-rail-title truncate">
                  {isOwnerOnly ? 'Cơ sở lưu trú của bạn' : 'Cơ sở trên hệ thống'}
                </h2>
              </div>
              <Link
                to="/hotels"
                className="min-h-[36px] px-2 -mr-2 rounded-lg text-xs font-semibold text-admin-teal hover:text-admin-teal-dark hover:bg-admin-teal-tint no-underline hover:underline inline-flex items-center gap-1 shrink-0 transition-colors"
              >
                <span>Xem tất cả</span>
                <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
              </Link>
            </div>

            {hotelsQuery.isPending ? (
              <Skeleton active paragraph={{ rows: 3 }} title={false} />
            ) : hotelsQuery.isError ? (
              <div className="rounded-[10px] border border-admin-border bg-admin-surface-soft p-3 text-xs text-admin-muted flex items-center justify-between gap-2">
                <span>Không thể tải danh sách cơ sở.</span>
                <Button size="small" onClick={() => void hotelsQuery.refetch()}>
                  Thử lại
                </Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-[10px] bg-admin-surface-soft border border-admin-border p-2.5">
                    <div className="text-lg font-bold text-admin-ink tabular-data leading-tight">
                      {totalHotels}
                    </div>
                    <div className="text-[11px] text-admin-muted mt-0.5">Tổng cơ sở</div>
                  </div>
                  <div className="rounded-[10px] bg-admin-teal-tint border border-admin-teal-border p-2.5">
                    <div className="text-lg font-bold text-admin-success tabular-data leading-tight">
                      {activeHotelsCount}
                    </div>
                    <div className="text-[11px] text-admin-teal-dark mt-0.5">Hoạt động</div>
                  </div>
                  <div className="rounded-[10px] bg-admin-warning-soft border border-admin-warning-border p-2.5">
                    <div className="text-lg font-bold text-admin-warning-ink tabular-data leading-tight">
                      {pendingHotelsCount}
                    </div>
                    <div className="text-[11px] text-admin-warning-ink mt-0.5">Chờ duyệt</div>
                  </div>
                </div>

                {totalHotels > managedHotels.length && (
                  <p className="text-[11px] text-admin-muted m-0">
                    Số liệu Hoạt động / Chờ duyệt tính trên {managedHotels.length} cơ sở gần nhất.
                  </p>
                )}

                {visibleHotels.length > 0 ? (
                  <ul className="list-none p-0 m-0 flex flex-col gap-2">
                    {visibleHotels.map((hotel) => (
                      <li key={hotel.id}>
                        <Link
                          to={`/hotels/${hotel.id}`}
                          className="rounded-[10px] border border-admin-border hover:border-admin-teal hover:bg-admin-surface-soft p-3 flex items-center justify-between gap-2.5 no-underline transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-admin-ink truncate">
                              {hotel.name}
                            </div>
                            <div className="text-[11px] text-admin-muted truncate mt-0.5">
                              {hotel.cityName || hotel.address}
                            </div>
                          </div>
                          <HotelStatusBadge status={hotel.status} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="rounded-[10px] border border-dashed border-admin-border-strong bg-admin-surface-soft p-4 text-center flex flex-col items-center gap-2">
                    <p className="text-xs text-admin-muted m-0">Chưa có khách sạn nào được tạo.</p>
                    {isOwnerOnly && (
                      <Link
                        to="/hotels/new"
                        className="min-h-[36px] px-2 inline-flex items-center gap-1.5 text-xs font-semibold text-admin-teal no-underline hover:underline"
                      >
                        <PlusOutlined aria-hidden="true" />
                        <span>Tạo khách sạn đầu tiên</span>
                      </Link>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </aside>

        {/* Right Main Content Column */}
        <section className="flex flex-col gap-4 min-w-0" aria-label="Thiết lập hồ sơ và bảo mật">
          {/* Accessible Segmented Tab Switcher */}
          <div role="tablist" aria-label="Danh mục hồ sơ" className="portal-profile-tabs self-start">
            <button
              ref={profileTabRef}
              type="button"
              role="tab"
              id="portal-tab-profile"
              tabIndex={activeTab === 'profile' ? 0 : -1}
              aria-selected={activeTab === 'profile'}
              aria-controls="portal-panel-profile"
              onClick={() => handleTabChange('profile')}
              onKeyDown={handleTabKeyDown}
              className={`portal-profile-tab ${activeTab === 'profile' ? 'is-active' : ''}`}
            >
              <UserOutlined aria-hidden="true" />
              <span>Thông tin hồ sơ</span>
            </button>
            <button
              ref={securityTabRef}
              type="button"
              role="tab"
              id="portal-tab-security"
              tabIndex={activeTab === 'security' ? 0 : -1}
              aria-selected={activeTab === 'security'}
              aria-controls="portal-panel-security"
              onClick={() => handleTabChange('security')}
              onKeyDown={handleTabKeyDown}
              className={`portal-profile-tab ${activeTab === 'security' ? 'is-active' : ''}`}
            >
              <LockOutlined aria-hidden="true" />
              <span>Bảo mật &amp; Mật khẩu</span>
            </button>
          </div>

          {/* Active Tab Panel */}
          <div
            role="tabpanel"
            id={activeTab === 'profile' ? 'portal-panel-profile' : 'portal-panel-security'}
            aria-labelledby={activeTab === 'profile' ? 'portal-tab-profile' : 'portal-tab-security'}
          >
            {activeTab === 'profile' ? (
              <PortalProfileDetailsForm
                key={currentUser.id}
                user={currentUser}
                isOwnerOnly={isOwnerOnly}
              />
            ) : (
              <PortalSecuritySection
                user={currentUser}
                onLogout={() => void handleLogout()}
                isLoggingOut={logout.isPending}
              />
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
