import { useEffect, useRef, useState, type ComponentType } from 'react'
import { CalendarOutlined, ClockCircleOutlined, EnvironmentOutlined, ReloadOutlined, TeamOutlined } from '@ant-design/icons'
import { Button, Modal } from 'antd'
import { Link } from 'react-router'
import { usePublicHotelDetailQuery } from '@/features/hotels'
import { BookingGuestReview } from '@/features/guest-reviews'
import { ErrorState } from '@/shared/ui/ErrorState'
import { PageLoading } from '@/shared/ui/PageLoading'
import { computeCheckInInstantMs } from '@/shared/lib/cancellation-policy'
import { type BookingSummary } from '../api/booking-api'
import { CancellationDialog } from './CancellationDialog'
import { tripGroups, useCustomerTrips } from '../hooks/use-customer-trips'
import { bookingStatusLabels } from '../model/booking-display'
import { checkoutDate, checkoutMoney } from '../model/client-checkout'
import { CustomerBookingDetailDrawer } from './CustomerBookingDetailDrawer'
import '@/shared/styles/customer-trips.css'

const tabs = [
  { id: 'upcoming', label: 'Sắp tới', emptyTitle: 'Chưa có đơn đặt phòng sắp tới' },
  { id: 'completed', label: 'Đã hoàn thành', emptyTitle: 'Chưa có chuyến đi đã hoàn thành' },
  { id: 'cancelled', label: 'Đã hủy', emptyTitle: 'Chưa có đơn đã hủy hoặc hết hạn' },
] as const
const tabFilterOptions: Record<(typeof tabs)[number]['id'], readonly string[]> = {
  upcoming: tripGroups.upcoming,
  completed: tripGroups.completed,
  cancelled: ['CANCELLED'],
}
const badgeTone: Record<string, string> = {
  PENDING_PAYMENT: 'warn', CONFIRMED: 'success', CHECKED_IN: 'success', CANCELLED: 'danger', EXPIRED: 'danger',
}
const tripDateOptions = { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' } as const
const tripDate = new Intl.DateTimeFormat('vi-VN', tripDateOptions)
const tripDateTime = new Intl.DateTimeFormat('vi-VN', { ...tripDateOptions, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
type Cover = ComponentType<{ hotelId: string }>

function isExpiredHold(booking: BookingSummary, now: number) {
  if (booking.status !== 'PENDING_PAYMENT' || !booking.expiresAt) return false
  const expiresAtMs = Date.parse(booking.expiresAt)
  return Number.isFinite(expiresAtMs) && expiresAtMs <= now
}

function flattenTrips(data: ReturnType<typeof useCustomerTrips>['data']) {
  return [...new Map(
    data?.pages.flatMap(page => page.flatMap(({ result }) => result.content.map(booking => [booking.id, booking] as const))) ?? [],
  ).values()]
}

export function CustomerBookingList({ CoverImage, initialTab = 'upcoming' }: { CoverImage: Cover; initialTab?: (typeof tabs)[number]['id'] }) {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>(initialTab)
  const [status, setStatus] = useState('')
  const [selectedId, setSelectedId] = useState<string>()
  const detailTrigger = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (selectedId) return
    const frame = window.requestAnimationFrame(() => detailTrigger.current?.focus({ preventScroll: true }))
    return () => window.cancelAnimationFrame(frame)
  }, [selectedId])
  const [now, setNow] = useState(Date.now)
  const upcoming = useCustomerTrips(tripGroups.upcoming)
  const completed = useCustomerTrips(tripGroups.completed)
  const cancelled = useCustomerTrips(tripGroups.cancelled)
  const filtered = useCustomerTrips(status ? [status] : [], Boolean(status) && status !== 'CANCELLED')
  const upcomingRaw = flattenTrips(upcoming.data)
  const earliestExpiry = upcomingRaw.reduce<number | undefined>((earliest, booking) => {
    if (booking.status !== 'PENDING_PAYMENT' || !booking.expiresAt) return earliest
    const ms = Date.parse(booking.expiresAt)
    if (!Number.isFinite(ms) || ms <= now) return earliest
    return earliest === undefined ? ms : Math.min(earliest, ms)
  }, undefined)

  useEffect(() => {
    if (earliestExpiry === undefined) return
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(0, Math.min(earliestExpiry - Date.now(), 2_147_483_647)),
    )
    return () => window.clearTimeout(timer)
  }, [earliestExpiry])

  const expiredPendingBookings = upcomingRaw.filter(booking => isExpiredHold(booking, now))
  const activeUpcomingBookings = upcomingRaw.filter(booking => !isExpiredHold(booking, now))
  const completedBookings = flattenTrips(completed.data)
  const cancelledBookings = [
    ...new Map([...flattenTrips(cancelled.data), ...expiredPendingBookings].map(booking => [booking.id, booking] as const)).values(),
  ]

  const upcomingTotal = upcoming.data?.pages[0]?.reduce((count, entry) => count + entry.result.totalElements, 0)
  const completedTotal = completed.data?.pages[0]?.reduce((count, entry) => count + entry.result.totalElements, 0)
  const cancelledTotal = cancelled.data?.pages[0]?.reduce((count, entry) => count + entry.result.totalElements, 0)
  const tabCounts: Record<(typeof tabs)[number]['id'], number | undefined> = {
    upcoming: upcomingTotal === undefined ? undefined : Math.max(0, upcomingTotal - expiredPendingBookings.length),
    completed: completedTotal,
    cancelled:
      cancelledTotal !== undefined
        ? cancelledTotal + expiredPendingBookings.length
        : expiredPendingBookings.length > 0
          ? expiredPendingBookings.length
          : undefined,
  }

  const usesCombinedCancelled = (tab === 'cancelled' && !status) || status === 'CANCELLED'
  const groups = { upcoming, completed, cancelled }
  const query = status ? filtered : groups[tab]
  const rawBookings = usesCombinedCancelled
    ? cancelledBookings
    : !status
      ? (tab === 'upcoming' ? activeUpcomingBookings : completedBookings)
      : status === 'PENDING_PAYMENT'
        ? flattenTrips(filtered.data).filter(booking => !isExpiredHold(booking, now))
        : flattenTrips(filtered.data)
  const bookings = [...rawBookings].sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))

  const isPending = usesCombinedCancelled ? (!bookings.length && (cancelled.isPending || upcoming.isPending)) : query.isPending
  const hasErrorWithoutData = usesCombinedCancelled
    ? (!bookings.length && ((cancelled.isError && !cancelled.data) || (upcoming.isError && !upcoming.data)))
    : (query.isError && !query.data)
  const activeError = usesCombinedCancelled ? (cancelled.error ?? upcoming.error) : query.error
  const hasPartialError = usesCombinedCancelled
    ? ((cancelled.isError && Boolean(cancelled.data)) || (upcoming.isError && Boolean(upcoming.data)))
    : query.isError
  const hasNextPage = usesCombinedCancelled ? (cancelled.hasNextPage || upcoming.hasNextPage) : query.hasNextPage
  const isFetchingNextPage = usesCombinedCancelled ? (cancelled.isFetchingNextPage || upcoming.isFetchingNextPage) : query.isFetchingNextPage
  const isFetching = usesCombinedCancelled ? (cancelled.isFetching || upcoming.isFetching) : query.isFetching

  const retryActive = () => {
    if (usesCombinedCancelled) {
      void Promise.all([
        cancelled.isFetchNextPageError ? cancelled.fetchNextPage() : cancelled.refetch(),
        upcoming.isFetchNextPageError ? upcoming.fetchNextPage() : upcoming.refetch(),
      ])
      return
    }
    void (query.isFetchNextPageError ? query.fetchNextPage() : query.refetch())
  }

  const loadMore = () => {
    if (usesCombinedCancelled) {
      void Promise.all([
        ...(cancelled.hasNextPage ? [cancelled.fetchNextPage()] : []),
        ...(upcoming.hasNextPage ? [upcoming.fetchNextPage()] : []),
      ])
      return
    }
    void query.fetchNextPage()
  }

  const currentTab = tabs.find(item => item.id === tab)!
  const [cancellationBooking, setCancellationBooking] = useState<BookingSummary>()
  const [reviewBookingId, setReviewBookingId] = useState<string>()

  function openDetails(bookingId: string, trigger: HTMLElement) {
    detailTrigger.current = trigger
    setSelectedId(bookingId)
  }

  return <section className="customer-trips" aria-label="Danh sách đặt phòng">
    <div className="tr-toolbar">
      <div className="tr-tabs" role="group" aria-label="Lọc theo nhóm đặt phòng">
        {tabs.map(item => (
          <button key={item.id} type="button" className="tr-tab" aria-pressed={tab === item.id} onClick={() => { setTab(item.id); setStatus('') }}>
            {item.label}{tabCounts[item.id] !== undefined && <span className="tr-count">{tabCounts[item.id]}</span>}
          </button>
        ))}
      </div>
      <div className="tr-filters">
        <select className="tr-select" aria-label="Lọc theo trạng thái đơn" value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">Tất cả trạng thái</option>
          {tabFilterOptions[tab].map(value => <option key={value} value={value}>{bookingStatusLabels[value]}</option>)}
        </select>
        <button className="tr-refresh" type="button" disabled={isFetching} onClick={() => {
          void Promise.all([upcoming.refetch(), completed.refetch(), cancelled.refetch(), ...(status && status !== 'CANCELLED' ? [filtered.refetch()] : [])])
        }}><ReloadOutlined />Làm mới</button>
      </div>
    </div>
    {isPending ? <PageLoading /> : hasErrorWithoutData ? (
      <ErrorState error={activeError} onRetry={retryActive} />
    ) : bookings.length ? (
      <>
        <ul className="tr-list">
          {bookings.map(booking => <CustomerTripCard key={booking.id} booking={booking} now={now} CoverImage={CoverImage}
            onDetails={trigger => openDetails(booking.id, trigger)} onCancel={() => setCancellationBooking(booking)} onReview={() => setReviewBookingId(booking.id)} cancelling={Boolean(cancellationBooking)} />)}
        </ul>
        {hasPartialError && <ErrorState error={activeError} onRetry={retryActive} />}
        {hasNextPage && <Button className="tr-more" loading={isFetchingNextPage} disabled={isFetching && !isFetchingNextPage} onClick={loadMore}>Xem thêm</Button>}
      </>
    ) : <div className="tr-empty">
      <CalendarOutlined aria-hidden="true" />
      <h2>{status ? 'Không có đơn đặt phòng phù hợp' : currentTab.emptyTitle}</h2>
      <p>Khi có đơn phù hợp, thông tin chuyến đi sẽ xuất hiện tại đây.</p>
      <Link to="/explore" className="tr-explore">Khám phá chỗ nghỉ</Link>
    </div>}
    <CustomerBookingDetailDrawer selectedId={selectedId} onClose={() => setSelectedId(undefined)} />
    {cancellationBooking && <CancellationDialog bookingId={cancellationBooking.id} hotelId={cancellationBooking.hotelId} onClose={() => setCancellationBooking(undefined)} />}
    <Modal open={Boolean(reviewBookingId)} title="Đánh giá kỳ nghỉ" onCancel={() => setReviewBookingId(undefined)} footer={null} destroyOnHidden mask={{ closable: false }}>
      {reviewBookingId && <BookingGuestReview bookingId={reviewBookingId} />}
    </Modal>
  </section>
}

function CustomerTripCard({ booking, now, CoverImage, onDetails, onCancel, onReview, cancelling }: {
  booking: BookingSummary; now: number; CoverImage: Cover; onDetails: (trigger: HTMLElement) => void; onCancel: () => void; onReview: () => void; cancelling: boolean
}) {
  const { hotel } = usePublicHotelDetailQuery(booking.hotelId)
  const expiredHold = isExpiredHold(booking, now)

  const cancelled = booking.status === 'CANCELLED' || booking.status === 'EXPIRED' || expiredHold
  const pending = booking.status === 'PENDING_PAYMENT' && !expiredHold
  const checkInTime = (hotel?.checkInTime ?? '14:00').slice(0, 5)
  const checkInCutoffMs = computeCheckInInstantMs(booking.checkIn, checkInTime)
  const pastCheckInCutoff = booking.status === 'CONFIRMED' && checkInCutoffMs !== null && now >= checkInCutoffMs
  const displayStatus = cancelled ? 'CANCELLED' : booking.status
  const hasRefundLink = booking.status === 'CANCELLED' || booking.status === 'EXPIRED'
  return <li className={cancelled ? 'tr-item is-cancelled' : 'tr-item'}>
    <article className="tr-card">
      <div className="tr-main">
        <div className="tr-media"><CoverImage hotelId={booking.hotelId} /></div>
        <div className="tr-body">
          <div className="tr-top">
            <span className={`tr-badge tr-badge-${badgeTone[displayStatus] ?? 'neutral'}`}><span className="tr-dot" aria-hidden="true" />{bookingStatusLabels[displayStatus] ?? displayStatus}</span>
            <span className="tr-code">{booking.bookingCode}</span>
          </div>
          <h2 className="tr-name">{hotel ? <Link to={`/stays/${booking.hotelId}`}>{hotel.name}</Link> : 'Đơn đặt phòng'}</h2>
          {booking.guestName && <p className="tr-room">{booking.guestName}</p>}
          <p className="tr-meta"><CalendarOutlined />{checkoutDate(booking.checkIn)} → {checkoutDate(booking.checkOut)} · {booking.nights} đêm</p>
          <p className="tr-meta"><TeamOutlined />{booking.adults} người lớn{booking.children ? ` · ${booking.children} trẻ em` : ''}</p>
          {hotel?.address && <p className="tr-place"><EnvironmentOutlined />{hotel.address}</p>}
        </div>
        <div className="tr-side">
          <p className="tr-price">{checkoutMoney(booking.totalAmount, booking.currency)}</p>
          <p className="tr-price-note">Tổng tiền đặt phòng</p>
          {pending && booking.expiresAt && <p className="tr-deadline"><ClockCircleOutlined />Thanh toán trước {tripDateTime.format(new Date(booking.expiresAt))}</p>}
          <div className="tr-buttons">
            {pending && <Link className="tr-pay-link" to={`/stays/${booking.hotelId}/booking/${booking.id}`}>Tiếp tục thanh toán</Link>}
            <Button onClick={event => onDetails(event.currentTarget)}>Xem chi tiết</Button>
            {booking.status === 'CHECKED_OUT' && <Button onClick={onReview}>Đánh giá kỳ nghỉ</Button>}
            {(pending || (booking.status === 'CONFIRMED' && !pastCheckInCutoff)) && (
              <button disabled={cancelling} className="tr-link is-danger" type="button" onClick={onCancel}>Hủy đặt phòng</button>
            )}
            {pastCheckInCutoff && (
              <p className="tr-cutoff-note">Đã qua giờ nhận phòng tiêu chuẩn ({checkInTime}) — không thể tự hủy trực tuyến</p>
            )}
            {hasRefundLink && <Link to={`/my-refunds?bookingId=${encodeURIComponent(booking.id)}`}>Theo dõi hoàn tiền</Link>}
          </div>
        </div>
      </div>
      <div className="tr-foot">
        <span>Đặt ngày {tripDate.format(new Date(booking.createdAt))}</span>
        <button className="tr-support" type="button" onClick={event => onDetails(event.currentTarget)}>Liên hệ hỗ trợ</button>
      </div>
    </article>
  </li>
}
