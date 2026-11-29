import '@/shared/styles/hotel-management.css'
import { useState, type CSSProperties } from 'react'
import {
  AppstoreOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  EllipsisOutlined,
  EnvironmentOutlined,
  EyeOutlined,
  HomeOutlined,
  InfoCircleOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  SettingOutlined,
  StarFilled,
  UnorderedListOutlined,
  UserOutlined,
} from '@ant-design/icons'
import {
  Button,
  Card,
  Dropdown,
  Input,
  Pagination,
  Segmented,
  Select,
  Skeleton,
  type MenuProps,
} from 'antd'
import { useNavigate } from 'react-router'
import { useCurrentUser } from '@/features/auth'
import {
  HotelStatusBadge,
  useCitiesQuery,
  useManagementHotelsQuery,
  useHotelCoverImage,
  type HotelStatus,
  type ManagementHotelSummary,
} from '@/features/hotels'
import { useHotelOwnerLookup, type AdminUser } from '@/features/users'
import { PageHeader } from '@/shared/ui/PageHeader'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'

type ViewMode = 'card' | 'table'

const STATUS_FILTER_OPTIONS: Array<{ label: string; value: HotelStatus | 'ALL' }> = [
  { label: 'Tất cả trạng thái', value: 'ALL' },
  { label: 'Đang hoạt động', value: 'ACTIVE' },
  { label: 'Chờ phê duyệt', value: 'PENDING_APPROVAL' },
  { label: 'Bản nháp', value: 'DRAFT' },
  { label: 'Tạm đình chỉ', value: 'SUSPENDED' },
  { label: 'Bị khóa', value: 'LOCKED' },
  { label: 'Từ chối duyệt', value: 'REJECTED' },
]

function HotelCardCover({ hotel }: { hotel: ManagementHotelSummary }) {
  const { data: coverUrl } = useHotelCoverImage(hotel.id, hotel.coverImageUrl)
  const displayUrl = coverUrl || hotel.coverImageUrl

  if (displayUrl) {
    return (
      <>
        <img
          src={displayUrl}
          alt={hotel.name}
          loading="lazy"
          decoding="async"
          className="hotel-card-cover-img w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
        />
        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />
      </>
    )
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#f3f8f6] via-[#e7f3ee] to-[#daede5] text-[#0b5f53] p-4 text-center select-none">
      <div className="w-11 h-11 rounded-2xl bg-white/90 shadow-2xs border border-[#cfe5dd] flex items-center justify-center mb-1.5 text-[#0b5f53]">
        <HomeOutlined className="text-lg opacity-85" />
      </div>
      <span className="text-xs font-semibold text-[#1e463d]">Chưa có ảnh bìa</span>
      <span className="text-[11px] text-[#526760]">Chờ tải ảnh đại diện</span>
    </div>
  )
}

function HotelTableThumbnail({ hotel }: { hotel: ManagementHotelSummary }) {
  const { data: coverUrl } = useHotelCoverImage(hotel.id, hotel.coverImageUrl)
  const displayUrl = coverUrl || hotel.coverImageUrl

  if (displayUrl) {
    return (
      <img
        src={displayUrl}
        alt={hotel.name}
        loading="lazy"
        decoding="async"
        className="w-full h-full object-cover"
      />
    )
  }

  return <HomeOutlined className="text-[#0b5f53] text-base" />
}

export function HotelManagementListPage() {
  const { isAdmin } = useCurrentUser()
  const navigate = useNavigate()

  const [page, setPage] = useState(0)
  const [status, setStatus] = useState<HotelStatus | 'ALL'>('ALL')
  const [keyword, setKeyword] = useState('')
  const [selectedOwnerId, setSelectedOwnerId] = useState<string>()
  const [viewMode, setViewMode] = useState<ViewMode>('card')
  const ownerId = isAdmin ? selectedOwnerId : undefined
  const ownerLookup = useHotelOwnerLookup(undefined, isAdmin)

  const citiesQuery = useCitiesQuery()
  const hotelsQuery = useManagementHotelsQuery({
    page,
    size: 12,
    ownerId,
  })

  const cities = citiesQuery.data ?? []
  const rawHotels = hotelsQuery.data?.content ?? []
  const totalElements = hotelsQuery.data?.totalElements ?? 0
  const totalPages = hotelsQuery.data?.totalPages ?? 1

  const ownerById = new Map<string, AdminUser>()
  for (const owner of ownerLookup.owners) {
    ownerById.set(owner.id, owner)
  }

  const getCityName = (hotel: ManagementHotelSummary) =>
    hotel.cityName ||
    cities.find((c) => c.id === hotel.cityId)?.name ||
    hotel.address ||
    'Việt Nam'

  const hotels = rawHotels.filter((h) => {
    if (status !== 'ALL' && h.status !== status) return false
    if (keyword.trim()) {
      const q = keyword.toLowerCase().trim()
      const ownerName = h.ownerUserId ? ownerById.get(h.ownerUserId)?.fullName?.toLowerCase() ?? '' : ''
      const matchName = h.name.toLowerCase().includes(q)
      const matchAddress = h.address?.toLowerCase().includes(q)
      const matchCity = getCityName(h).toLowerCase().includes(q)
      if (!matchName && !matchAddress && !matchCity && !ownerName.includes(q)) return false
    }
    return true
  })

  const statusCounts = {
    ACTIVE: rawHotels.filter((h) => h.status === 'ACTIVE').length,
    PENDING_APPROVAL: rawHotels.filter((h) => h.status === 'PENDING_APPROVAL').length,
    DRAFT: rawHotels.filter((h) => h.status === 'DRAFT').length,
    SUSPENDED: rawHotels.filter((h) => h.status === 'SUSPENDED' || h.status === 'LOCKED').length,
  }

  const quickChips: Array<{ value: HotelStatus | 'ALL'; label: string; count: number }> = [
    { value: 'ALL', label: 'Tất cả', count: rawHotels.length },
    { value: 'ACTIVE', label: 'Đang hoạt động', count: statusCounts.ACTIVE },
    { value: 'PENDING_APPROVAL', label: 'Chờ duyệt', count: statusCounts.PENDING_APPROVAL },
    { value: 'DRAFT', label: 'Bản nháp', count: statusCounts.DRAFT },
    ...(statusCounts.SUSPENDED > 0 ? [{ value: 'SUSPENDED' as const, label: 'Tạm đình chỉ', count: statusCounts.SUSPENDED }] : []),
  ]

  const resetFilters = () => {
    setPage(0)
    setStatus('ALL')
    setKeyword('')
    setSelectedOwnerId(undefined)
  }

  const buildMoreMenuItems = (hotel: ManagementHotelSummary): MenuProps['items'] => [
    {
      key: 'info',
      label: isAdmin ? 'Xem hồ sơ xét duyệt' : 'Chỉnh sửa thông tin',
      icon: <SettingOutlined />,
      onClick: () => navigate(`/hotels/${hotel.id}/${isAdmin ? 'review-requests' : 'info'}`),
    },
    {
      key: 'pricing',
      label: 'Biểu giá theo ngày',
      icon: <DollarOutlined />,
      onClick: () => navigate(`/hotels/${hotel.id}/pricing`),
    },
    {
      key: 'status',
      label: hotel.status === 'ACTIVE' ? 'Tạm ngưng hoạt động' : 'Kích hoạt / Cập nhật',
      icon: hotel.status === 'ACTIVE' ? <PauseCircleOutlined /> : <PlayCircleOutlined />,
      onClick: () => navigate(`/hotels/${hotel.id}/${isAdmin ? 'review-requests' : 'info'}`),
    },
    ...(hotel.status === 'ACTIVE'
      ? [
          {
            key: 'public',
            label: 'Xem trang công khai',
            icon: <EyeOutlined />,
            onClick: () => window.open(`/stays/${hotel.id}`, '_blank'),
          },
        ]
      : []),
  ]

  return (
    <div className="hotel-management-list-page w-full max-w-7xl mx-auto space-y-5">
      {/* 1. Header */}
      <PageHeader
        kicker="CƠ SỞ LƯU TRÚ"
        title="Khách sạn"
        description="Theo dõi toàn bộ danh sách khách sạn trực thuộc đối tác. Quản lý hồ sơ vận hành, loại phòng, giá bán và tiện ích lưu trú."
        extra={
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            onClick={() => navigate('/hotels/new')}
            className="!rounded-xl !bg-[#0b5f53] hover:!bg-[#08473e] !px-5 font-semibold"
          >
            Thêm khách sạn
          </Button>
        }
      />

      {/* 2. Unified Filter & View Toolbar */}
      <div className="bg-white rounded-2xl border border-[#dce7e3] p-4 space-y-3.5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#edf2f0]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#eef8f5] text-[#0b5f53] border border-[#cfe5dd] tabular-nums">
              Tổng {totalElements} khách sạn
            </span>
            {quickChips.map((chip) => {
              const active = status === chip.value
              return (
                <button
                  key={chip.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatus(chip.value)}
                  style={active ? { color: '#ffffff' } : undefined}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0b5f53] !text-white border-[#0b5f53]'
                      : 'bg-[#f8fbfa] text-[#40564f] border-[#dce7e3] hover:border-[#0b5f53]/50 hover:text-[#0b5f53]'
                  }`}
                >
                  <span>{chip.label}</span>
                  <span
                    className={`tabular-nums text-[11px] font-semibold ${
                      active ? 'text-[#d9f0ea]' : 'text-[#5f736e]'
                    }`}
                  >
                    {chip.count}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <span className="text-xs text-[#5f736e] font-medium hidden sm:inline">Chế độ xem:</span>
            <Segmented<ViewMode>
              value={viewMode}
              onChange={setViewMode}
              className="!p-1 !rounded-xl !bg-[#f1f6f4]"
              options={[
                { value: 'card', icon: <AppstoreOutlined />, label: 'Thẻ' },
                { value: 'table', icon: <UnorderedListOutlined />, label: 'Bảng' },
              ]}
            />
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <Input
            placeholder="Tìm kiếm theo tên khách sạn..."
            prefix={<SearchOutlined className="text-[#5f736e]" />}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            allowClear
            size="large"
            className="w-full lg:flex-1 rounded-xl"
          />

          {isAdmin && (
            <Select
              id="hotel-owner-filter"
              aria-label="Lọc theo chủ sở hữu"
              className="w-full lg:w-72"
              size="large"
              placeholder="Tất cả chủ sở hữu"
              value={ownerId}
              allowClear
              showSearch={{ optionFilterProp: 'label' }}
              loading={ownerLookup.isPending}
              disabled={ownerLookup.isPending || ownerLookup.isError}
              options={ownerLookup.owners.map((owner) => ({
                value: owner.id,
                label: `${owner.fullName} · ${owner.email}`,
              }))}
              notFoundContent="Không tìm thấy chủ sở hữu"
              onChange={(value: string | undefined) => {
                setSelectedOwnerId(value)
                setPage(0)
              }}
            />
          )}

          <Select
            aria-label="Lọc theo trạng thái"
            size="large"
            value={status}
            onChange={(val) => setStatus(val)}
            className="w-full lg:w-52"
            options={STATUS_FILTER_OPTIONS}
          />

          {(ownerId || keyword || status !== 'ALL') && (
            <Button
              type="text"
              icon={<ReloadOutlined />}
              onClick={resetFilters}
              className="!text-[#0b5f53] font-semibold shrink-0 self-start lg:self-center"
            >
              Đặt lại
            </Button>
          )}
        </div>

        {isAdmin && ownerLookup.isError && (
          <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-[#a12d28]">
            <span>Chưa tải được danh sách chủ sở hữu.</span>
            <Button size="small" onClick={() => void ownerLookup.refetch()}>Thử tải lại chủ sở hữu</Button>
            {ownerId && <Button size="small" onClick={resetFilters}>Xóa bộ lọc chủ sở hữu</Button>}
          </div>
        )}
      </div>

      {/* 3. List Content (Loading, Error, Empty, Card/Table) */}
      {hotelsQuery.isPending ? (
        viewMode === 'card' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <Card key={idx} className="rounded-2xl border border-[#dce7e3] overflow-hidden">
                <Skeleton.Image className="!w-full !h-44" active />
                <div className="p-4 space-y-3">
                  <Skeleton active paragraph={{ rows: 2 }} />
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="rounded-2xl border border-[#dce7e3] p-6">
            <Skeleton active paragraph={{ rows: 5 }} />
          </Card>
        )
      ) : hotelsQuery.isError ? (
        <Card className="rounded-2xl border border-[#dce7e3] p-6">
          <ErrorState
            error={hotelsQuery.error}
            retrying={hotelsQuery.isFetching}
            onRetry={() => void hotelsQuery.refetch()}
          />
        </Card>
      ) : hotels.length === 0 ? (
        <Card className={`rounded-2xl border border-[#dce7e3] p-10 text-center ${ownerId ? '[&_.ant-empty-description_strong]:text-[#1e463d]' : ''}`}>
          <EmptyState
            title={
              ownerId
                ? 'Chủ sở hữu này chưa có khách sạn'
                : keyword || status !== 'ALL'
                  ? 'Không tìm thấy khách sạn phù hợp'
                  : 'Chưa có khách sạn nào'
            }
            description={
              ownerId || keyword || status !== 'ALL'
                ? 'Thử đổi điều kiện tìm kiếm hoặc xóa bộ lọc để xem toàn bộ danh sách khách sạn.'
                : 'Bạn chưa khởi tạo cơ sở lưu trú nào trên hệ thống.'
            }
            action={
              <div className="flex flex-col sm:flex-row gap-3 justify-center mt-5">
                {(ownerId || keyword || status !== 'ALL') && (
                  <Button size="large" onClick={resetFilters}>
                    Xóa bộ lọc
                  </Button>
                )}
                <Button
                  type="primary"
                  size="large"
                  icon={<PlusOutlined />}
                  onClick={() => navigate('/hotels/new')}
                  className="!bg-[#0b5f53] hover:!bg-[#08473e] !rounded-xl !px-6 font-semibold"
                >
                  {ownerId || keyword || status !== 'ALL' ? 'Thêm khách sạn' : 'Tạo khách sạn đầu tiên'}
                </Button>
              </div>
            }
          />
        </Card>
      ) : viewMode === 'card' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {hotels.map((hotel, index) => {
              const cityName = getCityName(hotel)
              const roomCount = hotel.roomTypeCount
              const owner = hotel.ownerUserId ? ownerById.get(hotel.ownerUserId) : undefined

              return (
                <div
                  key={hotel.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Quản lý khách sạn ${hotel.name}`}
                  onClick={() => navigate(`/hotels/${hotel.id}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      navigate(`/hotels/${hotel.id}`)
                    }
                  }}
                  style={{ '--dash-delay': `${Math.min(index * 30, 240)}ms` } as CSSProperties}
                  className="dash-enter group bg-white rounded-2xl border border-[#dce7e3] hover:border-[#0b5f53]/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b5f53] focus-visible:ring-offset-2 transition-all duration-200 overflow-hidden cursor-pointer flex flex-col justify-between"
                >
                  <div className="flex-1 flex flex-col">
                    {/* Cover & Badges */}
                    <div className="relative h-44 bg-[#f3f8f6] overflow-hidden shrink-0">
                      <HotelCardCover hotel={hotel} />

                      <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
                        <HotelStatusBadge status={hotel.status} />
                      </div>

                      {hotel.starRating && (
                        <div className="absolute top-3 right-3 bg-slate-900/75 backdrop-blur-sm text-amber-300 px-2.5 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shadow-xs z-10 border border-white/10">
                          <StarFilled className="text-[10px] text-amber-400" />
                          <span>{hotel.starRating} sao</span>
                        </div>
                      )}
                    </div>

                    {/* Card Content */}
                    <div className="p-4 flex-1 flex flex-col gap-2.5">
                      <div>
                        <h3 className="text-base font-bold text-[#12211d] group-hover:text-[#0b5f53] transition-colors truncate m-0">
                          {hotel.name}
                        </h3>
                        <p
                          className="text-xs text-[#5f736e] flex items-center gap-1.5 mt-1 mb-0 truncate"
                          title={hotel.address || cityName}
                        >
                          <EnvironmentOutlined className="text-[#0b5f53] shrink-0" />
                          <span className="truncate">{cityName}</span>
                        </p>
                        {isAdmin && owner && (
                          <p
                            className="text-xs text-[#526760] flex items-center gap-1.5 mt-1 mb-0 truncate"
                            title={`${owner.fullName} · ${owner.email}`}
                          >
                            <UserOutlined className="text-[#0b5f53] shrink-0" />
                            <span className="truncate">{owner.fullName}</span>
                          </p>
                        )}
                      </div>

                      <div className="mt-auto pt-3 border-t border-[#edf2f0] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#1e293b]">
                          <HomeOutlined className="text-[#0b5f53]" />
                          <span>{roomCount === undefined ? 'Chưa tải số hạng phòng' : `${roomCount} loại phòng`}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#5f736e] tabular-nums">
                          <ClockCircleOutlined />
                          <span>{hotel.checkInTime ? `Nhận ${hotel.checkInTime.slice(0, 5)}` : 'Nhận 14:00'}</span>
                        </span>
                      </div>

                      <p className="m-0 text-[11.5px] text-[#526760] flex items-center gap-1.5" title={`Mở hồ sơ ${hotel.name} để xem tiến độ đầy đủ`}>
                        <InfoCircleOutlined className="text-[#0b5f53]" />
                        <span>Xem tiến độ trong hồ sơ</span>
                      </p>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div
                    className="px-4 py-3 bg-[#f9fcfb] border-t border-[#edf2f0] flex items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      type="primary"
                      icon={<SettingOutlined />}
                      onClick={() => navigate(`/hotels/${hotel.id}`)}
                      className="!flex-1 !h-9 !bg-[#0b5f53] hover:!bg-[#08473e] !text-white !font-semibold !text-xs !rounded-xl !shadow-2xs !border-0 flex items-center justify-center gap-1.5"
                    >
                      Quản lý
                    </Button>

                    <Button
                      icon={<DollarOutlined />}
                      onClick={() => navigate(`/hotels/${hotel.id}/pricing`)}
                      className="!flex-1 !h-9 !bg-[#eef8f5] hover:!bg-[#dfede7] !text-[#0b5f53] hover:!text-[#08473e] !border-[#cfe5dd] hover:!border-[#0b5f53] !font-semibold !text-xs !rounded-xl flex items-center justify-center gap-1.5"
                    >
                      Bảng giá
                    </Button>

                    <Dropdown menu={{ items: buildMoreMenuItems(hotel) }} trigger={['click']} placement="topRight">
                      <Button
                        type="default"
                        icon={<EllipsisOutlined className="text-base" />}
                        aria-label="Tùy chọn khác"
                        className="!w-9 !h-9 !min-w-[36px] !rounded-xl !border-[#dce7e3] !text-[#5f736e] hover:!bg-[#eef8f5] hover:!text-[#0b5f53] flex items-center justify-center !p-0"
                      />
                    </Dropdown>
                  </div>
                </div>
              )
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center sm:justify-end pt-2">
              <Pagination
                current={page + 1}
                total={totalElements}
                pageSize={12}
                onChange={(p) => setPage(p - 1)}
                showSizeChanger={false}
              />
            </div>
          )}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-2xl border border-[#dce7e3] overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f7fbfa] border-b border-[#dce7e3] text-[#40564f] uppercase tracking-wider font-bold text-[11px]">
                  <th className="py-3.5 px-4 min-w-[240px]">Khách sạn</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Hạng sao</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Loại phòng</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf2f0]">
                {hotels.map((hotel) => {
                  const cityName = getCityName(hotel)
                  const roomCount = hotel.roomTypeCount
                  const owner = hotel.ownerUserId ? ownerById.get(hotel.ownerUserId) : undefined

                  return (
                    <tr
                      key={hotel.id}
                      tabIndex={0}
                      role="row"
                      aria-label={`Khách sạn ${hotel.name}`}
                      onClick={() => navigate(`/hotels/${hotel.id}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          navigate(`/hotels/${hotel.id}`)
                        }
                      }}
                      className="hover:bg-[#f7fbfa] focus-visible:bg-[#eef8f5] focus-visible:outline-none transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-[#eef8f5] border border-[#dce7e3] overflow-hidden shrink-0 flex items-center justify-center">
                            <HotelTableThumbnail hotel={hotel} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-[#12211d] group-hover:text-[#0b5f53] transition-colors truncate max-w-[260px]">
                              {hotel.name}
                            </div>
                            <div
                              className="text-[11.5px] text-[#5f736e] truncate max-w-[280px] mt-0.5 flex items-center gap-1"
                              title={hotel.address || cityName}
                            >
                              <EnvironmentOutlined className="text-[#0b5f53] shrink-0" />
                              <span className="truncate">
                                {cityName}
                                {isAdmin && owner ? ` · ${owner.fullName}` : ''}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {hotel.starRating ? (
                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200/70 px-2.5 py-0.5 rounded-full font-semibold text-xs whitespace-nowrap">
                            <StarFilled className="text-[10px] text-amber-500" />
                            <span>{hotel.starRating} sao</span>
                          </span>
                        ) : (
                          <span className="text-[#5f736e]">Chưa xếp hạng</span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <HotelStatusBadge status={hotel.status} />
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex flex-col gap-0.5">
                          {roomCount === undefined ? (
                            <span className="text-xs text-[#526760]">Chưa tải số hạng phòng</span>
                          ) : (
                            <span className="inline-flex w-fit items-center px-2.5 py-0.5 rounded-full bg-[#eef8f5] text-[#0b5f53] border border-[#cfe5dd] text-xs font-semibold tabular-nums">
                              {roomCount} loại phòng
                            </span>
                          )}
                          <span className="text-[11px] text-[#5f736e] tabular-nums">
                            {hotel.checkInTime ? `Nhận ${hotel.checkInTime.slice(0, 5)}` : 'Nhận 14:00'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            type="primary"
                            size="small"
                            icon={<SettingOutlined />}
                            onClick={() => navigate(`/hotels/${hotel.id}`)}
                            className="!h-8 !px-3 !bg-[#0b5f53] hover:!bg-[#08473e] !text-white !font-semibold !text-xs !rounded-lg !border-0 inline-flex items-center gap-1"
                          >
                            Quản lý
                          </Button>
                          <Button
                            size="small"
                            icon={<DollarOutlined />}
                            onClick={() => navigate(`/hotels/${hotel.id}/pricing`)}
                            className="!h-8 !px-2.5 !bg-[#eef8f5] hover:!bg-[#dfede7] !text-[#0b5f53] hover:!text-[#08473e] !border-[#cfe5dd] hover:!border-[#0b5f53] !font-semibold !text-xs !rounded-lg inline-flex items-center gap-1"
                          >
                            Bảng giá
                          </Button>
                          <Dropdown menu={{ items: buildMoreMenuItems(hotel) }} trigger={['click']} placement="bottomRight">
                            <Button
                              size="small"
                              icon={<EllipsisOutlined />}
                              aria-label="Tùy chọn khác"
                              className="!w-8 !h-8 !rounded-lg !border-[#dce7e3] !text-[#5f736e] hover:!text-[#0b5f53] inline-flex items-center justify-center !p-0"
                            />
                          </Dropdown>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex justify-end p-4 border-t border-[#dce7e3] bg-[#fafcfb]">
              <Pagination
                current={page + 1}
                total={totalElements}
                pageSize={12}
                onChange={(p) => setPage(p - 1)}
                showSizeChanger={false}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
