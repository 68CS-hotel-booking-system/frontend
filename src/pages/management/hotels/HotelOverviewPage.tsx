import { useState, type CSSProperties } from 'react'
import {
  ArrowRightOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  EditOutlined,
  EnvironmentOutlined,
  EyeOutlined,
  HomeOutlined,
  PictureOutlined,
  ShopOutlined,
  StarFilled,
  StarOutlined,
} from '@ant-design/icons'
import { Button } from 'antd'
import { Link, useNavigate } from 'react-router'
import { useCurrentUser } from '@/features/auth'
import { useBookings } from '@/features/bookings'
import { HotelContractNotice, useFinanceDashboard } from '@/features/finance'
import { HotelReviewResultPanel } from '@/features/hotel-review-requests'
import {
  CompletionChecklist,
  HotelSalesControls,
  HotelStatusBadge,
  useHotelProfileAccess,
  useHotelWorkspace,
} from '@/features/hotels'

const CHECKLIST_KEYS = ['info', 'photos', 'amenities', 'rooms', 'pricing', 'policies'] as const

export function HotelOverviewPage() {
  const { hotel, hotelId, completion, refetch } = useHotelWorkspace()
  const navigate = useNavigate()
  const { isAdmin } = useCurrentUser()
  const { canEditProfile } = useHotelProfileAccess(hotel)
  const finance = useFinanceDashboard()
  const bookingsQuery = useBookings({ page: 0, size: 1 }, hotelId)
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null)

  if (!hotel) return null

  const contractSummary = finance.query.data?.hotels.find((item) => item.hotelId === hotelId)

  const missingCount = CHECKLIST_KEYS.filter(
    (key) => !completion.sections[key] && !completion.resourceStates?.[key as keyof typeof completion.resourceStates],
  ).length

  const bookingsCountDisplay = bookingsQuery.isPending
    ? '…'
    : bookingsQuery.isError
      ? '—'
      : bookingsQuery.data.totalElements

  const roomTypesCountDisplay = Array.isArray(hotel.roomTypes) ? hotel.roomTypes.length : '…'
  const imagesCountDisplay = typeof hotel.imageCount === 'number' ? `${hotel.imageCount} ảnh` : '…'
  const amenitiesSubLabel = Array.isArray(hotel.amenityIds) ? `${hotel.amenityIds.length} tiện ích` : 'Đang tải…'

  const locationText = [hotel.address, hotel.cityName].filter(Boolean).join(', ') || 'Việt Nam'
  const clampedPercent = Math.min(100, Math.max(0, completion.percent))
  const showCoverImage = Boolean(hotel.coverImageUrl) && failedCoverUrl !== hotel.coverImageUrl

  const shortcuts = [
    {
      title: 'Danh sách đặt phòng',
      description: 'Theo dõi đơn mới, check-in/out và gán phòng vật lý.',
      to: `/hotels/${hotelId}/bookings`,
      icon: CalendarOutlined,
    },
    {
      title: 'Giá & Tồn kho',
      description: 'Cập nhật giá bán theo ngày và số phòng mở bán.',
      to: `/hotels/${hotelId}/pricing`,
      icon: DollarOutlined,
    },
    {
      title: 'Quản lý phòng',
      description: 'Thiết lập hạng phòng, sức chứa và danh sách phòng.',
      to: `/hotels/${hotelId}/rooms`,
      icon: ShopOutlined,
    },
    {
      title: 'Đánh giá khách',
      description: 'Xem nhận xét và phản hồi trải nghiệm từ khách lưu trú.',
      to: `/hotels/${hotelId}/reviews`,
      icon: StarOutlined,
    },
  ]

  return (
    <div className="hotel-overview-page w-full max-w-6xl mx-auto space-y-6">
      {/* 1. Hero Property Identity Card */}
      <section
        className="bg-white rounded-2xl border border-[#dce7e3] overflow-hidden shadow-2xs dash-enter"
        style={{ '--dash-delay': '0ms' } as CSSProperties}
        aria-labelledby="hotel-overview-title"
      >
        <div className="flex flex-col md:flex-row">
          <div className="md:w-80 h-52 md:h-auto relative bg-[#eef8f5] shrink-0 overflow-hidden">
            {showCoverImage && hotel.coverImageUrl ? (
              <img
                src={hotel.coverImageUrl}
                alt={hotel.name}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-cover"
                onError={() => setFailedCoverUrl(hotel.coverImageUrl ?? null)}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#f3f8f6] via-[#e7f3ee] to-[#daede5] text-[#0b5f53] p-4 text-center select-none">
                <div
                  className="w-11 h-11 rounded-2xl bg-white/90 border border-[#cfe5dd] flex items-center justify-center mb-1.5"
                  aria-hidden="true"
                >
                  <HomeOutlined className="text-lg opacity-85" />
                </div>
                <span className="text-xs font-semibold text-[#1e463d]">Chưa có ảnh bìa</span>
              </div>
            )}

            {hotel.starRating && (
              <div className="absolute top-3 left-3 bg-[#12211d]/85 backdrop-blur-sm text-amber-200 px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap border border-white/15">
                <StarFilled className="text-xs text-amber-300" aria-hidden="true" />
                <span>{hotel.starRating} sao</span>
              </div>
            )}
          </div>

          <div className="p-5 sm:p-6 flex-1 min-w-0 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <HotelStatusBadge status={hotel.status} />
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#f4f8f7] text-[#344a44] border border-[#dce7e3] tabular-nums">
                  <ClockCircleOutlined aria-hidden="true" />
                  <span>
                    Nhận {hotel.checkInTime?.slice(0, 5) || '14:00'} · Trả {hotel.checkOutTime?.slice(0, 5) || '12:00'}
                  </span>
                </span>
              </div>

              <h1 id="hotel-overview-title" className="hotel-ov-title break-words">
                {hotel.name}
              </h1>

              <p className="text-xs text-[#344a44] flex items-start gap-1.5 m-0">
                <EnvironmentOutlined className="text-[#0b5f53] mt-0.5 shrink-0" aria-hidden="true" />
                <span className="break-words">{locationText}</span>
              </p>

              {hotel.description && (
                <p className="text-xs text-[#526760] line-clamp-2 leading-relaxed m-0">
                  {hotel.description}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-[#edf2f0] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                {canEditProfile && (
                  <Button
                    icon={<EditOutlined aria-hidden="true" />}
                    onClick={() => navigate(`/hotels/${hotelId}/info`)}
                    className="!h-11 !px-4 !rounded-xl font-semibold"
                  >
                    Chỉnh sửa hồ sơ
                  </Button>
                )}
                {hotel.status === 'ACTIVE' && (
                  <a
                    href={`/stays/${hotelId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hotel-ov-btn-primary"
                    aria-label="Xem trang công khai (mở trong tab mới)"
                  >
                    <EyeOutlined aria-hidden="true" />
                    <span>Xem trang công khai</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4 Real KPI Metric Cards */}
      <section aria-label="Chỉ số tổng quan cơ sở">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* KPI 1: Profile Completion */}
          <div
            className="rounded-2xl border border-[#dce7e3] bg-white p-4 flex flex-col justify-between gap-2.5 shadow-2xs dash-enter"
            style={{ '--dash-delay': '40ms' } as CSSProperties}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#526760]">Hồ sơ hoàn thiện</span>
              <span
                className="w-8 h-8 rounded-lg bg-[#eef8f5] text-[#0b5f53] flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <CheckCircleOutlined />
              </span>
            </div>
            <div className="text-2xl font-bold text-[#12211d] tabular-nums leading-none">
              {completion.percent}%
            </div>
            <div className="space-y-1.5">
              <div
                role="progressbar"
                aria-valuenow={clampedPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Tiến độ hoàn thiện hồ sơ khách sạn"
                className="h-1.5 w-full rounded-full bg-[#eef8f5] overflow-hidden"
              >
                <div
                  className="h-full rounded-full bg-[#0b5f53] transition-all duration-300"
                  style={{ width: `${clampedPercent}%` }}
                />
              </div>
              <div className="text-xs font-medium text-[#526760]">
                {missingCount === 0 ? 'Đầy đủ tiêu chí' : `Còn ${missingCount} mục`}
              </div>
            </div>
          </div>

          {/* KPI 2: Total Bookings */}
          <Link
            to={`/hotels/${hotelId}/bookings`}
            className="hotel-ov-kpi-link text-left rounded-2xl border border-[#dce7e3] bg-white p-4 flex flex-col justify-between gap-2.5 shadow-2xs hover:border-[#0b5f53]/50 hover:bg-[#f7fbfa] transition-colors dash-enter"
            style={{ '--dash-delay': '80ms' } as CSSProperties}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-xs font-medium text-[#526760]">Đơn đặt phòng</span>
              <span
                className="w-8 h-8 rounded-lg bg-[#eef8f5] text-[#0b5f53] flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <CalendarOutlined />
              </span>
            </div>
            <div className="text-2xl font-bold text-[#12211d] tabular-nums leading-none">
              {bookingsCountDisplay}
            </div>
            <div className="text-xs font-semibold text-[#0b5f53] flex items-center gap-1">
              <span>Xem danh sách đơn</span>
              <ArrowRightOutlined className="text-xs" aria-hidden="true" />
            </div>
          </Link>

          {/* KPI 3: Room Types */}
          <Link
            to={`/hotels/${hotelId}/rooms`}
            className="hotel-ov-kpi-link text-left rounded-2xl border border-[#dce7e3] bg-white p-4 flex flex-col justify-between gap-2.5 shadow-2xs hover:border-[#0b5f53]/50 hover:bg-[#f7fbfa] transition-colors dash-enter"
            style={{ '--dash-delay': '120ms' } as CSSProperties}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-xs font-medium text-[#526760]">Hạng phòng</span>
              <span
                className="w-8 h-8 rounded-lg bg-[#eef8f5] text-[#0b5f53] flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <ShopOutlined />
              </span>
            </div>
            <div className="text-2xl font-bold text-[#12211d] tabular-nums leading-none">
              {roomTypesCountDisplay}
            </div>
            <div className="text-xs font-semibold text-[#0b5f53] flex items-center gap-1">
              <span>Quản lý hạng phòng</span>
              <ArrowRightOutlined className="text-xs" aria-hidden="true" />
            </div>
          </Link>

          {/* KPI 4: Photos & Amenities */}
          <Link
            to={`/hotels/${hotelId}/photos`}
            className="hotel-ov-kpi-link text-left rounded-2xl border border-[#dce7e3] bg-white p-4 flex flex-col justify-between gap-2.5 shadow-2xs hover:border-[#0b5f53]/50 hover:bg-[#f7fbfa] transition-colors dash-enter"
            style={{ '--dash-delay': '160ms' } as CSSProperties}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-xs font-medium text-[#526760]">Hình ảnh &amp; Tiện ích</span>
              <span
                className="w-8 h-8 rounded-lg bg-[#eef8f5] text-[#0b5f53] flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <PictureOutlined />
              </span>
            </div>
            <div className="text-2xl font-bold text-[#12211d] tabular-nums leading-none">
              {imagesCountDisplay}
            </div>
            <div className="text-xs font-medium text-[#526760] tabular-nums">
              {amenitiesSubLabel}
            </div>
          </Link>
        </div>
      </section>

      {/* 3. 2-Column Asymmetric Bento Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Primary Column */}
        <div className="xl:col-span-8 space-y-6 min-w-0">
          {/* Quick Operational Shortcuts */}
          <section className="space-y-3" aria-labelledby="shortcuts-heading">
            <h2 id="shortcuts-heading" className="hotel-ov-section-title">
              Truy cập nhanh vận hành
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {shortcuts.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="hotel-ov-shortcut-link group text-left rounded-2xl border border-[#dce7e3] bg-white p-4 flex items-start gap-3.5 hover:border-[#0b5f53]/50 hover:bg-[#f7fbfa] hover:shadow-xs transition-all"
                  >
                    <div
                      className="w-10 h-10 rounded-xl bg-[#eef8f5] border border-[#cfe5dd] text-[#0b5f53] flex items-center justify-center shrink-0 text-base"
                      aria-hidden="true"
                    >
                      <Icon />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[#12211d] group-hover:text-[#0b5f53] transition-colors flex items-center justify-between gap-2">
                        <span className="truncate">{item.title}</span>
                        <ArrowRightOutlined
                          aria-hidden="true"
                          className="hotel-ov-shortcut-arrow text-xs text-[#526760] group-hover:text-[#0b5f53] group-hover:translate-x-0.5 transition-all shrink-0"
                        />
                      </div>
                      <p className="text-xs text-[#526760] mt-1 mb-0 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>

          <CompletionChecklist
            hotel={hotel}
            completion={completion}
            acceptingBookings={contractSummary?.acceptingBookings}
            onRetry={refetch}
          />
        </div>

        {/* Right Operational Sidebar */}
        <aside className="xl:col-span-4 space-y-5 min-w-0" aria-label="Trạng thái hợp đồng, xét duyệt và mở bán">
          <HotelContractNotice hotelId={hotelId} layout="stacked" />
          <HotelReviewResultPanel hotelId={hotelId} isAdmin={isAdmin} />
          <HotelSalesControls hotelId={hotelId} status={hotel.status} />
        </aside>
      </div>
    </div>
  )
}
