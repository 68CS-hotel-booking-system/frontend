import type { CSSProperties } from 'react'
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
import { useNavigate } from 'react-router'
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
            {hotel.coverImageUrl ? (
              <img
                src={hotel.coverImageUrl}
                alt={hotel.name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#f3f8f6] via-[#e7f3ee] to-[#daede5] text-[#0b5f53] p-4 text-center select-none">
                <div className="w-11 h-11 rounded-2xl bg-white/90 border border-[#cfe5dd] flex items-center justify-center mb-1.5">
                  <HomeOutlined className="text-lg opacity-85" />
                </div>
                <span className="text-xs font-semibold text-[#1e463d]">Chưa có ảnh bìa</span>
              </div>
            )}

            {hotel.starRating && (
              <div className="absolute top-3 left-3 bg-slate-900/75 backdrop-blur-sm text-amber-300 px-2.5 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap border border-white/10">
                <StarFilled className="text-[10px] text-amber-400" />
                <span>{hotel.starRating} sao</span>
              </div>
            )}
          </div>

          <div className="p-5 sm:p-6 flex-1 min-w-0 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0b5f53]">
                  TỔNG QUAN CƠ SỞ
                </span>
                <HotelStatusBadge status={hotel.status} />
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#f4f8f7] text-[#40564f] border border-[#dce7e3] tabular-nums">
                  <ClockCircleOutlined />
                  <span>
                    Nhận {hotel.checkInTime?.slice(0, 5) || '14:00'} · Trả {hotel.checkOutTime?.slice(0, 5) || '12:00'}
                  </span>
                </span>
              </div>

              <h1
                id="hotel-overview-title"
                className="text-2xl sm:text-[26px] font-bold tracking-[-0.03em] text-[#12211d] leading-tight m-0 break-words"
              >
                {hotel.name}
              </h1>

              <p className="text-xs text-[#526760] flex items-start gap-1.5 m-0">
                <EnvironmentOutlined className="text-[#0b5f53] mt-0.5 shrink-0" />
                <span className="break-words">{locationText}</span>
              </p>

              {hotel.description && (
                <p className="text-xs text-[#40564f] line-clamp-2 leading-relaxed m-0">
                  {hotel.description}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-[#edf2f0] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {canEditProfile && (
                  <Button
                    icon={<EditOutlined />}
                    onClick={() => navigate(`/hotels/${hotelId}/info`)}
                    className="!rounded-xl font-semibold"
                  >
                    Chỉnh sửa hồ sơ
                  </Button>
                )}
                {hotel.status === 'ACTIVE' && (
                  <Button
                    type="primary"
                    icon={<EyeOutlined />}
                    onClick={() => window.open(`/stays/${hotelId}`, '_blank')}
                    className="!bg-[#0b5f53] hover:!bg-[#08473e] !rounded-xl font-semibold"
                  >
                    Xem trang công khai
                  </Button>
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
              <span className="w-8 h-8 rounded-lg bg-[#eef8f5] text-[#0b5f53] flex items-center justify-center shrink-0">
                <CheckCircleOutlined />
              </span>
            </div>
            <div className="text-2xl font-bold text-[#12211d] tabular-nums leading-none">
              {completion.percent}%
            </div>
            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-[#eef8f5] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0b5f53] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, completion.percent))}%` }}
                />
              </div>
              <div className="text-[11px] font-medium text-[#5f736e]">
                {missingCount === 0 ? 'Đầy đủ tiêu chí' : `Còn ${missingCount} mục`}
              </div>
            </div>
          </div>

          {/* KPI 2: Total Bookings */}
          <button
            type="button"
            onClick={() => navigate(`/hotels/${hotelId}/bookings`)}
            className="text-left rounded-2xl border border-[#dce7e3] bg-white p-4 flex flex-col justify-between gap-2.5 shadow-2xs hover:border-[#0b5f53]/50 transition-colors cursor-pointer dash-enter"
            style={{ '--dash-delay': '80ms' } as CSSProperties}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-xs font-medium text-[#526760]">Đơn đặt phòng</span>
              <span className="w-8 h-8 rounded-lg bg-[#eef8f5] text-[#0b5f53] flex items-center justify-center shrink-0">
                <CalendarOutlined />
              </span>
            </div>
            <div className="text-2xl font-bold text-[#12211d] tabular-nums leading-none">
              {bookingsCountDisplay}
            </div>
            <div className="text-[11px] font-medium text-[#0b5f53] flex items-center gap-1">
              <span>Xem danh sách đơn</span>
              <ArrowRightOutlined className="text-[10px]" />
            </div>
          </button>

          {/* KPI 3: Room Types */}
          <button
            type="button"
            onClick={() => navigate(`/hotels/${hotelId}/rooms`)}
            className="text-left rounded-2xl border border-[#dce7e3] bg-white p-4 flex flex-col justify-between gap-2.5 shadow-2xs hover:border-[#0b5f53]/50 transition-colors cursor-pointer dash-enter"
            style={{ '--dash-delay': '120ms' } as CSSProperties}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-xs font-medium text-[#526760]">Hạng phòng</span>
              <span className="w-8 h-8 rounded-lg bg-[#eef8f5] text-[#0b5f53] flex items-center justify-center shrink-0">
                <ShopOutlined />
              </span>
            </div>
            <div className="text-2xl font-bold text-[#12211d] tabular-nums leading-none">
              {roomTypesCountDisplay}
            </div>
            <div className="text-[11px] font-medium text-[#0b5f53] flex items-center gap-1">
              <span>Quản lý hạng phòng</span>
              <ArrowRightOutlined className="text-[10px]" />
            </div>
          </button>

          {/* KPI 4: Photos & Amenities */}
          <button
            type="button"
            onClick={() => navigate(`/hotels/${hotelId}/photos`)}
            className="text-left rounded-2xl border border-[#dce7e3] bg-white p-4 flex flex-col justify-between gap-2.5 shadow-2xs hover:border-[#0b5f53]/50 transition-colors cursor-pointer dash-enter"
            style={{ '--dash-delay': '160ms' } as CSSProperties}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className="text-xs font-medium text-[#526760]">Hình ảnh &amp; Tiện ích</span>
              <span className="w-8 h-8 rounded-lg bg-[#eef8f5] text-[#0b5f53] flex items-center justify-center shrink-0">
                <PictureOutlined />
              </span>
            </div>
            <div className="text-2xl font-bold text-[#12211d] tabular-nums leading-none">
              {imagesCountDisplay}
            </div>
            <div className="text-[11px] font-medium text-[#5f736e] tabular-nums">
              {amenitiesSubLabel}
            </div>
          </button>
        </div>
      </section>

      {/* 3. 2-Column Asymmetric Bento Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Primary Column */}
        <div className="xl:col-span-8 space-y-6 min-w-0">
          {/* Quick Operational Shortcuts */}
          <section className="space-y-3" aria-labelledby="shortcuts-heading">
            <h2 id="shortcuts-heading" className="text-sm font-bold text-[#12211d] m-0">
              Truy cập nhanh vận hành
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {shortcuts.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => navigate(item.to)}
                    className="group text-left rounded-2xl border border-[#dce7e3] bg-white p-4 flex items-start gap-3.5 hover:border-[#0b5f53]/50 hover:shadow-xs transition-all cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#eef8f5] border border-[#cfe5dd] text-[#0b5f53] flex items-center justify-center shrink-0 text-base">
                      <Icon />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[#12211d] group-hover:text-[#0b5f53] transition-colors flex items-center justify-between gap-2">
                        <span className="truncate">{item.title}</span>
                        <ArrowRightOutlined className="text-xs text-[#5f736e] group-hover:text-[#0b5f53] group-hover:translate-x-0.5 transition-all shrink-0" />
                      </div>
                      <p className="text-xs text-[#526760] mt-1 mb-0 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </button>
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
          <HotelContractNotice hotelId={hotelId} />
          <HotelReviewResultPanel hotelId={hotelId} isAdmin={isAdmin} />
          <HotelSalesControls hotelId={hotelId} status={hotel.status} />
        </aside>
      </div>
    </div>
  )
}
