import '@/shared/styles/hotel-management.css'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Button, Result, Tooltip } from 'antd'
import { Link, Outlet, useLocation, useNavigate, useParams } from 'react-router'
import {
  ArrowLeftOutlined,
  EyeOutlined,
  LeftOutlined,
  RightOutlined,
} from '@ant-design/icons'
import { useCurrentUser } from '@/features/auth'
import { ReviewStatusTag, useHotelReviewRequests } from '@/features/hotel-review-requests'
import { PageLoading } from '@/shared/ui/PageLoading'
import {
  HotelStatusBadge,
  HotelSwitcher,
  HotelWorkspaceProvider,
  useHotelWorkspace,
  useManagementHotelDetailQuery,
  useHotelImagesQuery,
  useScopedAmenitiesQuery,
} from '@/features/hotels'
import { useManagementRoomTypesQuery } from '@/features/rooms'
import { HOTEL_WORKSPACE_NAV_ITEMS } from '@/config/navigation.config'

function WorkspaceProgressStatus() {
  const { hotel, hotelId, completion } = useHotelWorkspace()
  const latestReview = useHotelReviewRequests(hotelId, 0, 1)
  const states = Object.values(completion.resourceStates ?? {})
  const label = states.includes('loading') ? 'Đang tải hồ sơ…' : states.includes('error') ? 'Chưa tải đủ hồ sơ' : `Hoàn thiện ${completion.percent}%`
  return <div className="flex flex-wrap items-center gap-2">
    <span className="text-xs font-semibold text-[#0b5f53] sm:hidden">{label}</span>
    {hotel && <HotelStatusBadge status={hotel.status} />}
    {latestReview.data?.content[0]?.status === 'PENDING' && <ReviewStatusTag status="PENDING" />}
  </div>
}

interface HotelWorkspaceNavProps {
  hotelId: string
  hotel: {
    imageCount?: number
    roomTypes?: unknown[]
  }
}

function HotelWorkspaceNav({ hotelId, hotel }: HotelWorkspaceNavProps) {
  const location = useLocation()
  const navRef = useRef<HTMLElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const updateScrollState = useCallback(() => {
    const el = navRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    setCanScrollLeft(scrollLeft > 4)
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 4)
  }, [])

  useEffect(() => {
    const el = navRef.current
    if (!el) return

    updateScrollState()

    const onScroll = () => updateScrollState()
    el.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', updateScrollState)

    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        updateScrollState()
      })
      resizeObserver.observe(el)
    }

    return () => {
      el.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', updateScrollState)
      resizeObserver?.disconnect()
    }
  }, [updateScrollState])

  // Tự động cuộn tab active vào giữa tầm nhìn khi chuyển trang
  useEffect(() => {
    const el = navRef.current
    if (!el) return
    const activeTab = el.querySelector<HTMLElement>('[aria-current="page"]')
    if (activeTab) {
      const prefersReduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      activeTab.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'nearest',
      })
    }
  }, [location.pathname])

  const handleScroll = (direction: 'left' | 'right') => {
    const el = navRef.current
    if (!el) return
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const scrollAmount = Math.max(el.clientWidth * 0.6, 220)
    el.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: prefersReduced ? 'auto' : 'smooth',
    })
  }

  const handleWheel = (e: React.WheelEvent<HTMLElement>) => {
    const el = navRef.current
    if (!el) return
    if (e.deltaX === 0 && e.deltaY !== 0 && el.scrollWidth > el.clientWidth) {
      el.scrollLeft += e.deltaY
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 lg:px-6 flex items-center gap-1.5">
      {/* Nút cuộn trái (không che chữ tab, hiển thị từ sm trở lên) */}
      {canScrollLeft && (
        <Tooltip title="Cuộn sang trái" placement="bottom">
          <button
            type="button"
            onClick={() => handleScroll('left')}
            aria-label="Cuộn sang trái"
            className="hidden sm:inline-flex w-11 h-11 rounded-xl bg-white border border-[#bfd3cd] shadow-2xs items-center justify-center text-[#0b5f53] hover:bg-[#eef8f5] hover:border-[#0b5f53] transition-colors cursor-pointer shrink-0"
          >
            <LeftOutlined className="text-xs" aria-hidden="true" />
          </button>
        </Tooltip>
      )}

      {/* Dàn hàng ngang các hạng mục quản lý */}
      <div className="relative flex-1 min-w-0">
        {canScrollLeft && (
          <div
            className="sm:hidden pointer-events-none absolute left-0 top-0 bottom-0 w-5 bg-gradient-to-r from-white to-transparent z-10"
            aria-hidden="true"
          />
        )}
        <nav
          ref={navRef}
          onWheel={handleWheel}
          className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none scroll-smooth select-none"
          aria-label="Các hạng mục quản lý khách sạn"
        >
          {HOTEL_WORKSPACE_NAV_ITEMS.map((item) => {
            const targetPath = item.path ? `/hotels/${hotelId}/${item.path}` : `/hotels/${hotelId}`
            const isOverview = !item.path
            const isActive = isOverview
              ? location.pathname === `/hotels/${hotelId}` || location.pathname === `/hotels/${hotelId}/`
              : location.pathname.startsWith(targetPath)

            const Icon = item.icon

            // Dynamic badges for operator feedback
            let badgeCount: number | null = null
            if (item.key === 'photos' && typeof hotel.imageCount === 'number') {
              badgeCount = hotel.imageCount
            } else if (item.key === 'rooms' && Array.isArray(hotel.roomTypes)) {
              badgeCount = hotel.roomTypes.length
            }

            return (
              <Link
                key={item.key}
                to={targetPath}
                className={`inline-flex items-center gap-2 min-h-[44px] px-3 sm:px-3.5 py-2.5 text-[13px] border-b-2 transition-colors shrink-0 no-underline select-none ${
                  isActive
                    ? 'border-[#0b5f53] text-[#0b5f53] font-bold'
                    : 'border-transparent text-[#526760] hover:text-[#12211d] hover:border-[#bfd3cd] font-medium'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="text-sm shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
                {badgeCount !== null && (
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded-full transition-colors ${
                      isActive
                        ? 'bg-[#eef8f5] text-[#0b5f53] border border-[#cfe5dd] font-bold'
                        : 'bg-[#eef3f1] text-[#344a44] border border-[#dce7e3] font-semibold'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>
        {canScrollRight && (
          <div
            className="sm:hidden pointer-events-none absolute right-0 top-0 bottom-0 w-5 bg-gradient-to-l from-white to-transparent z-10"
            aria-hidden="true"
          />
        )}
      </div>

      {/* Nút cuộn phải (không che chữ tab, hiển thị từ sm trở lên) */}
      {canScrollRight && (
        <Tooltip title="Cuộn sang phải" placement="bottom">
          <button
            type="button"
            onClick={() => handleScroll('right')}
            aria-label="Cuộn sang phải"
            className="hidden sm:inline-flex w-11 h-11 rounded-xl bg-white border border-[#bfd3cd] shadow-2xs items-center justify-center text-[#0b5f53] hover:bg-[#eef8f5] hover:border-[#0b5f53] transition-colors cursor-pointer shrink-0"
          >
            <RightOutlined className="text-xs" aria-hidden="true" />
          </button>
        </Tooltip>
      )}
    </div>
  )
}

export function HotelWorkspaceLayout() {
  const { hotelId = '' } = useParams<{ hotelId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { isAdmin } = useCurrentUser()
  const latestReview = useHotelReviewRequests(hotelId, 0, 1)
  const detailQuery = useManagementHotelDetailQuery(hotelId)
  const roomTypesQuery = useManagementRoomTypesQuery(hotelId, detailQuery.isSuccess)
  const imagesQuery = useHotelImagesQuery(hotelId, detailQuery.isSuccess)

  const latestReviewStatus = latestReview.data?.content[0]?.status
  const currentHotelStatus = detailQuery.data?.status
  const refetchHotel = detailQuery.refetch
  const refetchImages = imagesQuery.refetch
  const refetchRoomTypes = roomTypesQuery.refetch

  useEffect(() => {
    if (latestReviewStatus === 'APPROVED' && currentHotelStatus === 'DRAFT') void refetchHotel()
  }, [latestReviewStatus, currentHotelStatus, refetchHotel])

  const amenitiesQuery = useScopedAmenitiesQuery({ hotelId })
  const refetchAmenities = amenitiesQuery.refetch

  const resourceStates = useMemo(
    () => ({
      photos: imagesQuery.isError ? ('error' as const) : imagesQuery.isPending ? ('loading' as const) : undefined,
      amenities: amenitiesQuery.isError ? ('error' as const) : amenitiesQuery.isPending ? ('loading' as const) : undefined,
      rooms: roomTypesQuery.isError ? ('error' as const) : roomTypesQuery.isPending ? ('loading' as const) : undefined,
      pricing: roomTypesQuery.isError ? ('error' as const) : roomTypesQuery.isPending ? ('loading' as const) : undefined,
    }),
    [
      imagesQuery.isError,
      imagesQuery.isPending,
      amenitiesQuery.isError,
      amenitiesQuery.isPending,
      roomTypesQuery.isError,
      roomTypesQuery.isPending,
    ],
  )

  const detailData = detailQuery.data
  const amenitiesSuccess = amenitiesQuery.isSuccess
  const amenitiesData = amenitiesQuery.data
  const roomTypesSuccess = roomTypesQuery.isSuccess
  const roomTypesData = roomTypesQuery.data
  const imagesSuccess = imagesQuery.isSuccess
  const imagesData = imagesQuery.data

  const hotel = useMemo(() => {
    if (!detailData) return undefined
    return {
      ...detailData,
      amenityIds:
        amenitiesSuccess && amenitiesData
          ? [
              ...amenitiesData.catalogAmenities.map((amenity) => amenity.id),
              ...amenitiesData.customAmenities.filter((amenity) => amenity.attached).map((amenity) => amenity.id),
            ]
          : undefined,
      ...(roomTypesSuccess && roomTypesData
        ? {
            roomTypes: roomTypesData.map((type) => ({ ...type, hotelId, isActive: type.active })),
          }
        : {}),
      ...(imagesSuccess && imagesData
        ? {
            imageCount: imagesData.length,
            coverImageUrl: imagesData.find((image) => image.cover)?.url ?? imagesData[0]?.url ?? null,
          }
        : {}),
    }
  }, [
    detailData,
    amenitiesSuccess,
    amenitiesData,
    roomTypesSuccess,
    roomTypesData,
    imagesSuccess,
    imagesData,
    hotelId,
  ])

  const handleWorkspaceRefetch = useCallback(() => {
    void refetchHotel()
    void refetchImages()
    void refetchRoomTypes()
    void refetchAmenities()
  }, [refetchHotel, refetchImages, refetchRoomTypes, refetchAmenities])

  if (detailQuery.isPending) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <PageLoading />
      </div>
    )
  }

  if (detailQuery.isError || !hotel) {
    return (
      <div className="p-8">
        <Result
          status="404"
          title="Không tìm thấy khách sạn"
          subTitle="Khách sạn không tồn tại hoặc bạn không có quyền quản lý cơ sở này."
          extra={
            <Button
              type="primary"
              className="!bg-[#0b5f53] !rounded-xl !min-h-[44px]"
              onClick={() => navigate('/hotels')}
            >
              Về danh sách khách sạn
            </Button>
          }
        />
      </div>
    )
  }

  const isOverviewRoute =
    location.pathname === `/hotels/${hotelId}` || location.pathname === `/hotels/${hotelId}/`

  return (
    <HotelWorkspaceProvider
      hotel={hotel}
      hotelId={hotelId}
      isLoading={detailQuery.isPending}
      isError={detailQuery.isError}
      error={detailQuery.error}
      resourceStates={resourceStates}
      refetch={handleWorkspaceRefetch}
    >
      <div className="hotel-workspace-shell flex flex-col flex-1 min-w-0 -m-4 lg:-m-6">
        {/* HEADER QUẢN LÝ CƠ SỞ & DÀN HÀNG NGANG CÁC HẠNG MỤC */}
        <header
          data-hotel-workspace-header
          className="bg-white/95 backdrop-blur-md border-b border-[#dce7e3] md:sticky md:top-[64px] z-30 shadow-2xs"
          aria-label="Thanh điều hướng chi tiết khách sạn"
        >
          {/* Hàng 1: Nút quay lại danh sách + Nút đổi khách sạn & Trạng thái hồ sơ */}
          <div className="max-w-6xl mx-auto px-4 lg:px-6 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 border-b border-[#edf2f0]">
            <div className="flex items-center gap-2.5 min-w-0 w-full sm:w-auto sm:flex-1">
              <Tooltip title="Về danh sách khách sạn" placement="bottom">
                <Button
                  type="text"
                  icon={<ArrowLeftOutlined className="text-sm" aria-hidden="true" />}
                  onClick={() => void navigate('/hotels')}
                  aria-label="Về danh sách khách sạn"
                  className="!w-11 !h-11 !rounded-xl !text-[#526760] hover:!text-[#0b5f53] hover:!bg-[#eef8f5] flex items-center justify-center !p-0 shrink-0"
                />
              </Tooltip>
              <div className="h-5 w-px bg-[#dce7e3] shrink-0" aria-hidden="true" />
              <HotelSwitcher />
            </div>

            <div className="flex items-center justify-end gap-2 shrink-0 w-full sm:w-auto">
              {hotel.status === 'ACTIVE' && !isOverviewRoute && (
                <a
                  href={`/stays/${hotelId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hotel-ov-btn-secondary !hidden sm:!inline-flex !px-3.5"
                  aria-label="Xem trang công khai (mở trong tab mới)"
                >
                  <EyeOutlined aria-hidden="true" />
                  <span>Xem trang công khai</span>
                </a>
              )}
              <WorkspaceProgressStatus />
            </div>
          </div>

          {/* Hàng 2: Dàn hàng ngang các hạng mục quản lý */}
          <HotelWorkspaceNav hotelId={hotelId} hotel={hotel} />
        </header>

        {/* Viewport nội dung trang con - Luôn căn giữa màn hình */}
        <div className="flex-1 min-w-0 p-4 lg:p-6">
          <div className="max-w-6xl mx-auto w-full">
            {(isAdmin || latestReview.data?.content[0]?.status === 'PENDING') && <div className="mb-5"><Alert showIcon type="info" title={isAdmin ? 'Chế độ xem dành cho quản trị viên' : 'Hồ sơ đang chờ xét duyệt'} description={<span>{isAdmin ? 'Nội dung của Owner chỉ được xem; xét duyệt trong hồ sơ đã gửi.' : 'Nội dung hồ sơ đang khóa chỉnh sửa. Bạn vẫn có thể theo dõi kết quả và quản lý vận hành.'} <Link to={`/hotels/${hotelId}/review-requests`}>Xem hồ sơ xét duyệt</Link></span>} /></div>}
            <Outlet />
          </div>
        </div>
      </div>
    </HotelWorkspaceProvider>
  )
}
