import { useEffect, useRef, useState } from 'react'
import { Modal } from 'antd'
import { ExternalLink, MapPin, Star } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { usePublicHotelDetailQuery } from '@/features/hotels'
import { checkoutHref } from '@/features/bookings'
import { PublicGuestReviews, usePublicGuestReviews } from '@/features/guest-reviews'
import { PublicRoomTypePhotos } from '@/features/rooms'
import { AuthModal, useSession } from '@/features/auth'
import { cancellationPolicyLabel, getHotelCancellationTiers, summarizeHotelCancellationPolicy } from '@/shared/lib/cancellation-policy'
import { earliestBookableCheckInDate } from '@/shared/lib/business-time'
import { ClientGuestPicker, ClientStayDatePicker, ClientHotelGallery, HotelDetailActions, HotelDetailIcon, HotelAmenityIcon, useStayQuote, type StayParams } from '@/features/discovery'
import '@/shared/styles/stay-detail-design.css'

const detailSections = [
  ['about', 'Giới thiệu'],
  ['amenities', 'Tiện ích'],
  ['rooms', 'Hạng phòng'],
  ['reviews', 'Đánh giá'],
  ['policies', 'Chính sách & Vị trí'],
] as const

const money = (amount: number, currency: string) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency }).format(amount)

export function HotelDetailPage() {
  const { hotelId = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo: unknown = location.state?.listingReturn
  const listingReturn = typeof returnTo === 'string' && /^(?:\/|\/explore|\/saved-stays|\/account\/saved-stays)(?:[?#].*)?$/.test(returnTo)
    ? returnTo
    : '/explore'
  const session = useSession()
  const [loginPrompt, setLoginPrompt] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(null)
  const pendingCheckout = useRef<{ href: string; totalAmount: number; currency: string } | null>(null)
  const [url, setUrl] = useSearchParams()
  const validId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(hotelId)
  const detail = usePublicHotelDetailQuery(validId ? hotelId : undefined)
  const reviewQuery = usePublicGuestReviews(validId ? hotelId : '', { page: 0, size: 5, rating: undefined })
  const reviewSummary = reviewQuery.data?.summary
  const roomId = url.get('roomTypeId') ?? ''
  const [amenitiesOpen, setAmenitiesOpen] = useState(false)
  const [descriptionOpen, setDescriptionOpen] = useState(false)
  const [policyOpen, setPolicyOpen] = useState(false)
  const [visibleSection, setVisibleSection] = useState('')
  const tabsWrapRef = useRef<HTMLDivElement>(null)
  const tabsNavRef = useRef<HTMLElement>(null)
  const [tabsStuck, setTabsStuck] = useState(false)
  const [tabIndicator, setTabIndicator] = useState<{ left: number; width: number } | null>(null)
  const activeSection = visibleSection || location.hash.replace(/^#stay-/, '') || 'about'
  // Both requests must finish before section anchors exist in the rendered page.
  const detailReady = Boolean(detail.hotel) && !detail.isLoading && !detail.isError
  useEffect(() => {
    if (!detailReady) return
    const ids = detailSections.map(([id]) => id)
    let rafId = 0

    const updateActiveSection = () => {
      rafId = 0
      const nodes = ids
        .map(id => [id, document.getElementById(`stay-${id}`)] as const)
        .filter((pair): pair is readonly [typeof ids[number], HTMLElement] => Boolean(pair[1]))
      if (!nodes.length) return

      const headerHeight = window.innerWidth <= 639 ? 65 : 81
      const wrapTop = tabsWrapRef.current?.getBoundingClientRect().top
      if (wrapTop !== undefined) {
        const stuck = wrapTop <= headerHeight + 1
        setTabsStuck(prev => (prev === stuck ? prev : stuck))
      }

      const threshold = headerHeight + 57 + 80
      const nearBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24

      let next: string = nodes[0][0]
      if (nearBottom) {
        next = nodes[nodes.length - 1][0]
      } else {
        for (const [id, node] of nodes) {
          if (node.getBoundingClientRect().top <= threshold) {
            next = id
          }
        }
      }
      setVisibleSection(prev => (prev === next ? prev : next))
    }

    const scheduleUpdate = () => {
      if (rafId) return
      rafId = window.requestAnimationFrame(updateActiveSection)
    }

    updateActiveSection()
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
    }
  }, [detailReady])
  useEffect(() => {
    if (!detailReady) return
    const nav = tabsNavRef.current
    if (!nav) return

    let disposed = false
    const measureIndicator = () => {
      if (disposed) return
      const activeEl = nav.querySelector<HTMLElement>('.pdp-tab[aria-current="location"]')
      if (!activeEl) return
      const next = { left: activeEl.offsetLeft, width: activeEl.offsetWidth }
      setTabIndicator(prev =>
        prev && prev.left === next.left && prev.width === next.width ? prev : next,
      )
    }

    measureIndicator()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measureIndicator) : null
    observer?.observe(nav)
    window.addEventListener('resize', measureIndicator, { passive: true })
    void document.fonts?.ready.then(measureIndicator)
    return () => {
      disposed = true
      observer?.disconnect()
      window.removeEventListener('resize', measureIndicator)
    }
  }, [detailReady, activeSection])
  useEffect(() => {
    if (!detailReady || !location.hash.startsWith('#stay-')) return
    const target = document.getElementById(location.hash.slice(1))
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' })
  }, [detailReady, location.hash])
  const filters = useRef<HTMLDivElement>(null)
  const [bookingOpen, setBookingOpen] = useState(false)
  const bookingClose = useRef<HTMLButtonElement>(null)
  const bookingTrigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!bookingOpen) return
    bookingClose.current?.focus({ preventScroll: true })
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prevOverflow }
  }, [bookingOpen])

  function openBooking(trigger: HTMLButtonElement) {
    bookingTrigger.current = trigger
    setBookingOpen(true)
  }

  function closeBooking() {
    setBookingOpen(false)
    requestAnimationFrame(() => bookingTrigger.current?.focus({ preventScroll: true }))
  }
  // This customer flow always reserves exactly one room, including old links with quantity > 1.
  const params: StayParams = { checkIn: url.get('checkIn') ?? '', checkOut: url.get('checkOut') ?? '', adults: Number(url.get('adults') ?? 1), children: Number(url.get('children') ?? 0), quantity: 1 }
  const nights = (Date.parse(params.checkOut) - Date.parse(params.checkIn)) / 86400000
  const earliestCheckIn = earliestBookableCheckInDate()
  const valid = Boolean(params.checkIn && params.checkOut && params.checkIn >= earliestCheckIn && nights > 0 && nights <= 30 && Number.isInteger(params.adults) && params.adults >= 1 && Number.isInteger(params.children) && params.children >= 0)
  const acceptingBookings = detail.hotel?.acceptingBookings !== false
  const { inventory, quote, available } = useStayQuote(hotelId, params, roomId, valid && validId && acceptingBookings)
  const update = (values: Record<string, string>) => {
    const next = new URLSearchParams(url)
    Object.entries(values).forEach(([key, value]) => next.set(key, value))
    next.delete('quantity')
    setUrl(next, { replace: true, preventScrollReset: true, state: location.state })
  }
  const selected = detail.roomTypes.find(room => room.id === roomId)
  const currentQuote = valid && available && !inventory.isFetching && !inventory.isError && !quote.isFetching && !quote.isError ? quote.data : undefined
  if (!validId) return (
    <div className="stay-detail-design">
      <div className="wrap">
        <section className="stay-state-card" role="status">
          <h1 className="sec-title">Không tìm thấy khách sạn.</h1>
          <div className="stay-state-actions">
            <Link className="stay-detail-outline" to="/">Về trang chủ</Link>
          </div>
        </section>
      </div>
    </div>
  )
  if (detail.isLoading) return (
    <div className="stay-detail-design">
      <div className="wrap">
        <section className="stay-state-card" role="status">
          <p>Đang tải khách sạn…</p>
        </section>
      </div>
    </div>
  )
  if (detail.isError || !detail.hotel) return (
    <div className="stay-detail-design">
      <div className="wrap">
        <section className="stay-state-card" role="alert">
          <h1 className="sec-title">Không tìm thấy hoặc không tải được khách sạn.</h1>
          <div className="stay-state-actions">
            <button type="button" className="stay-detail-outline" onClick={detail.refetch}>Thử lại</button>
            <Link className="crumb" to="/">Về trang chủ</Link>
          </div>
        </section>
      </div>
    </div>
  )
  const hotel = detail.hotel
  if (!acceptingBookings) return (
    <div className="stay-detail-design">
      <div className="wrap">
        <section className="stay-state-card" role="status">
          <h1 className="sec-title">{hotel.name}</h1>
          <p className="sec-sub">Khách sạn tạm ngừng nhận đặt phòng.</p>
          <div className="stay-state-actions">
            <Link className="stay-detail-outline" to="/explore">Tìm khách sạn khác</Link>
          </div>
        </section>
      </div>
    </div>
  )
  const selectedInventory = valid && !inventory.isError && !inventory.isFetching ? inventory.data?.roomTypes.find(r => r.roomTypeId === roomId) : undefined
  return <div className="stay-detail-design">
    <div className="wrap">
      <div className="crumb-row">
        <Link className="crumb" to={listingReturn} viewTransition><HotelDetailIcon name="back" />Quay lại danh sách</Link>
      </div>
      <header className="pdp-head">
        <div>
          <h1 className="pdp-title">{hotel.name}</h1>
          <div className="pdp-meta">
            {reviewSummary && reviewSummary.averageRating !== null && reviewSummary.totalReviews > 0 && (
              <>
                <Link
                  className="meta-rating"
                  to={{ search: location.search, hash: '#stay-reviews' }}
                  state={location.state}
                  preventScrollReset
                  onClick={() => setVisibleSection('reviews')}
                >
                  <Star size={14} fill="currentColor" aria-hidden="true" />
                  <strong>{new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(reviewSummary.averageRating)}</strong>
                  <span>· {reviewSummary.totalReviews} đánh giá</span>
                </Link>
                <span className="dot-sep" aria-hidden="true">·</span>
              </>
            )}
            {hotel.starRating != null && <><span>Khách sạn {hotel.starRating} sao</span><span className="dot-sep" aria-hidden="true">·</span></>}
            <Link className="meta-loc" to={{ search: location.search, hash: '#stay-policies' }} state={location.state} preventScrollReset onClick={() => setVisibleSection('policies')}>{hotel.address}</Link>
          </div>
        </div>
        <div className="pdp-actions"><HotelDetailActions hotelId={hotelId} name={hotel.name} /></div>
      </header>
      <ClientHotelGallery hotelId={hotelId} hotelName={hotel.name} />
    </div>
    <div ref={tabsWrapRef} className={`pdp-tabs-wrap${tabsStuck ? ' is-stuck' : ''}`}>
      <nav ref={tabsNavRef} className={`wrap pdp-tabs${tabIndicator ? ' has-indicator' : ''}`} aria-label="Thông tin khách sạn">
        {detailSections.map(([id, label]) => (
          <Link key={id} className="pdp-tab" to={{ search: location.search, hash: `#stay-${id}` }}
            state={location.state} preventScrollReset
            onClick={() => setVisibleSection(id)}
            aria-current={activeSection === id ? 'location' : undefined}>{label}</Link>
        ))}
        <span
          className="pdp-tab-indicator"
          aria-hidden="true"
          style={tabIndicator ? { transform: `translate3d(${tabIndicator.left}px, 0, 0) scaleX(${tabIndicator.width})` } : undefined}
        />
      </nav>
    </div>
    <div className="wrap pdp-grid">
      <div className="pdp-main">
        <section id="stay-about" className="pdp-sec">
          <div className="sec-head"><h2 className="sec-title">Giới thiệu về khách sạn</h2></div>
          <p id="stay-description" className={`stay-description${!descriptionOpen && (hotel.description?.length ?? 0) > 700 ? ' is-collapsed' : ''}`}>{hotel.description || 'Chưa có thông tin giới thiệu.'}</p>
          {(hotel.description?.length ?? 0) > 700 && <button className="intro-toggle" type="button" aria-expanded={descriptionOpen} aria-controls="stay-description" onClick={() => setDescriptionOpen(open => !open)}>{descriptionOpen ? 'Thu gọn' : 'Đọc thêm về chỗ ở'}</button>}
        </section>
        <section id="stay-amenities" className="pdp-sec">
          <div className="sec-head"><h2 className="sec-title">Nơi này có những gì cho bạn</h2><p className="sec-sub">Tiện ích khách sạn</p></div>
          {hotel.amenities?.length ? <>
            <ul className="amenity-grid">{hotel.amenities.slice(0, 10).map(a => <li className="amenity" key={a.id}><HotelAmenityIcon code={a.code} name={a.name} /><span>{a.name}</span></li>)}</ul>
            {hotel.amenities.length > 10 && <button type="button" className="stay-detail-outline" onClick={() => setAmenitiesOpen(true)}>Hiển thị tất cả {hotel.amenities.length} tiện nghi</button>}
          </> : <p>Chưa có thông tin tiện ích.</p>}
        </section>
        <section id="stay-rooms" className="pdp-sec">
          <div className="sec-head">
            <h2 className="sec-title">Chọn hạng phòng</h2>
            <p className="sec-sub">Lựa chọn hạng phòng phù hợp với kỳ nghỉ của bạn</p>
          </div>
          {!detail.roomTypes.length && <p className="sec-sub">Chưa có hạng phòng được công bố.</p>}
          <div className="rooms">{detail.roomTypes.map(room => {
          const state = valid && !inventory.isError ? inventory.data?.roomTypes.find(r => r.roomTypeId === room.id) : undefined
          const capacity = state?.maxOccupancy ?? room.maxOccupancy
          const totalSelectedGuests = params.adults + params.children
          const overCapacity = valid && ((capacity != null && totalSelectedGuests > capacity) || params.adults > room.maxAdults || params.children > room.maxChildren)
          const unavailableRoom = overCapacity || (valid && !inventory.isFetching && !inventory.isError && (!state?.isAvailable || state.pricePerNight == null))
          const selectedRoom = roomId === room.id
          const stockClass = !valid || inventory.isFetching
            ? 'room-stock'
            : inventory.isError || overCapacity || (state && !state.isAvailable)
              ? 'room-stock is-unavailable'
              : state?.isAvailable && state.availableQuantity <= 2
                ? 'room-stock is-low'
                : state?.isAvailable
                  ? 'room-stock is-available'
                  : 'room-stock'
          const stockText = !valid ? 'Chọn ngày để kiểm tra phòng trống' : overCapacity ? `Vượt sức chứa tối đa (${capacity ?? room.maxAdults} khách)` : inventory.isFetching ? 'Đang kiểm tra phòng trống…' : inventory.isError ? 'Chưa xác định tình trạng phòng' : state?.isAvailable ? `Còn ${state.availableQuantity} phòng phù hợp` : 'Không có phòng phù hợp với lựa chọn này'
          return <article key={room.id} className={`hotel-room-card${selectedRoom ? ' is-selected' : ''}`}>
            <div className="hotel-room-content">
            <PublicRoomTypePhotos hotelId={hotelId} roomTypeId={room.id} name={room.name} />
            <div className="hotel-room-info"><div className="hotel-room-title"><h3>{room.name}</h3>{selectedRoom && <span className="hotel-room-selected">Đang chọn</span>}</div>{room.description && <p>{room.description}</p>}
              <ul className="hotel-room-chips" aria-label="Sức chứa"><li><HotelDetailIcon name="guests" /><span>{room.maxAdults} người lớn · {room.maxChildren} trẻ em</span></li>{capacity != null && <li>Tối đa {capacity} khách</li>}</ul>
              {!!room.amenities?.length && <ul className="hotel-room-amenities" aria-label="Tiện ích hạng phòng">{room.amenities.map(a => <li key={a.id}><HotelAmenityIcon code={a.code} name={a.name} />{a.name}</li>)}</ul>}
            </div>
            </div>
            <div className="room-buy">
              <div className="room-buy-main">
                {valid && inventory.isFetching ? <p>Đang tải giá…</p> : state?.pricePerNight != null ? (
                  <p className="room-price">{money(state.pricePerNight, state.currency)}<span>/ đêm</span></p>
                ) : <p>{!valid ? 'Chọn ngày để xem giá' : overCapacity ? `Tối đa ${capacity ?? room.maxAdults} khách` : 'Chưa có giá phù hợp'}</p>}
                {valid && !inventory.isFetching && !inventory.isError && state?.totalEstimatedPrice != null && (
                  <small>{money(state.totalEstimatedPrice, state.currency)} / {nights} đêm · tạm tính</small>
                )}
                <p className={stockClass}>{stockText}</p>
              </div>
              <button type="button" className="room-cta" aria-pressed={selectedRoom} disabled={unavailableRoom && !selectedRoom} onClick={event => {
                update({ roomTypeId: room.id })
                if (window.matchMedia('(max-width: 1023px)').matches) openBooking(event.currentTarget)
                else if (!valid) filters.current?.querySelector<HTMLButtonElement>('.hotel-stay-date-trigger')?.focus()
              }}>{selectedRoom ? 'Đã chọn phòng' : unavailableRoom ? 'Không khả dụng' : 'Chọn phòng'}</button>
            </div>
          </article>
        })}</div>
        </section>
        <section id="stay-reviews" className="pdp-sec">
          <PublicGuestReviews hotelId={hotelId} />
        </section>
        <section id="stay-policies" className="pdp-sec">
          <div className="sec-head"><h2 className="sec-title">Quy định &amp; thông tin lưu trú</h2><p className="sec-sub">Những điều bạn cần biết trước khi đặt và nhận phòng</p></div>
          <div className="policy-list">
            <div className="policy-schedule" role="group" aria-label="Giờ nhận và trả phòng">
              <div className="policy-slot">
                <HotelDetailIcon name="checkIn" />
                <div className="policy-slot-body">
                  <span className="policy-slot-label">Nhận phòng</span>
                  <strong className="policy-slot-time">Từ {hotel.checkInTime.slice(0, 5)} mỗi ngày</strong>
                </div>
              </div>
              <div className="policy-slot">
                <HotelDetailIcon name="checkOut" />
                <div className="policy-slot-body">
                  <span className="policy-slot-label">Trả phòng</span>
                  <strong className="policy-slot-time">Trước {hotel.checkOutTime.slice(0, 5)}</strong>
                </div>
              </div>
            </div>
            <div className="policy-disclosure">
              <button
                type="button"
                className="policy-disclosure-trigger"
                aria-expanded={policyOpen}
                aria-controls="stay-cancel-details"
                onClick={() => setPolicyOpen(open => !open)}
              >
                <span className="policy-disclosure-main">
                  <HotelDetailIcon name="policy" />
                  <span className="policy-disclosure-copy">
                    <strong className="policy-cancel-title">Chính sách hủy · {cancellationPolicyLabel(hotel.cancellationPolicy)}</strong>
                    <span className="policy-cancel-summary">{summarizeHotelCancellationPolicy(hotel)}</span>
                  </span>
                </span>
                <span className="policy-disclosure-cue">
                  <span>{policyOpen ? 'Thu gọn' : 'Xem chi tiết'}</span>
                  <HotelDetailIcon name="chevron" />
                </span>
              </button>
              {policyOpen && (
                <div id="stay-cancel-details" className="policy-disclosure-panel">
                  <ol className="policy-tiers">
                    {getHotelCancellationTiers(hotel).map(tier => (
                      <li key={tier.key} className={`policy-tier policy-tier--${tier.tone}`}>
                        <span className="policy-tier-head">
                          <span className="policy-tier-dot" aria-hidden="true" />
                          <strong className="policy-tier-rate">{tier.refundLabel}</strong>
                        </span>
                        <p className="policy-tier-cond">{tier.condition}</p>
                      </li>
                    ))}
                  </ol>
                  <p className="policy-cancel-note">
                    Mốc thời gian tính theo giờ nhận phòng tiêu chuẩn ({hotel.checkInTime.slice(0, 5)}) của khách sạn.
                  </p>
                </div>
              )}
            </div>
          </div>
          <div className="map-block">
            <h3 className="sec-title">Vị trí &amp; chỉ dẫn di chuyển</h3>
            <div className="location-card">
              <div className="location-card-main">
                <span className="location-pin" aria-hidden="true"><MapPin size={18} /></span>
                <div className="location-copy">
                  <p className="location-address">{hotel.address}</p>
                  {hotel.latitude != null && hotel.longitude != null && (
                    <span className="location-coords">{hotel.latitude.toFixed(4)}° N, {hotel.longitude.toFixed(4)}° E</span>
                  )}
                </div>
              </div>
              {hotel.latitude != null && hotel.longitude != null && (
                <a
                  className="stay-detail-outline location-cta"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${hotel.latitude},${hotel.longitude}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Mở trong Google Maps</span>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </section>
      </div>
      <aside
        id="stay-booking"
        className={`booking${bookingOpen ? ' is-open' : ''}`}
        role={bookingOpen ? 'dialog' : undefined}
        aria-modal={bookingOpen ? true : undefined}
        aria-label="Đặt phòng của bạn"
        onKeyDown={event => {
          if (event.key === 'Escape' && bookingOpen && !event.defaultPrevented && event.currentTarget.contains(event.target as Node) && !(event.target as HTMLElement).closest('[aria-expanded="true"]')) {
            closeBooking()
            return
          }
          if (event.key === 'Tab' && bookingOpen && !event.defaultPrevented) {
            const focusables = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')).filter(el => el.offsetParent !== null || el === document.activeElement)
            if (!focusables.length) return
            const first = focusables[0]
            const last = focusables[focusables.length - 1]
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault()
              last.focus()
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault()
              first.focus()
            }
          }
        }}
      >
        <button ref={bookingClose} className="book-close" type="button" aria-label="Đóng bảng đặt phòng" onClick={closeBooking}>×</button>
        <div className="book-card">
          <div className="book-price-row">
            <strong className="book-price">{selectedInventory?.pricePerNight != null ? <>{money(selectedInventory.pricePerNight, selectedInventory.currency)} <small>/ đêm</small></> : 'Đặt phòng của bạn'}</strong>
          </div>
          <div className="hotel-stay-filters book-dates" ref={filters} role="group" aria-label="Ngày lưu trú và số khách">
            <ClientStayDatePicker today={earliestCheckIn} checkIn={params.checkIn} checkOut={params.checkOut} onChange={dates => update(dates)} />
            <ClientGuestPicker label="Khách" showRoomCount autoAdjustOverflow value={{ adults: params.adults, children: params.children }} roomTypes={detail.roomTypes.map(room => ({ ...room, maxOccupancy: inventory.data?.roomTypes.find(r => r.roomTypeId === room.id)?.maxOccupancy ?? room.maxOccupancy }))} selectedRoomId={roomId} onChange={guests => update({ adults: String(guests.adults), children: String(guests.children) })} />
          </div>
          {!valid && <p className="book-note">Chọn ngày lưu trú hợp lệ (tối đa 30 đêm) và số khách để xem giá.</p>}
          {inventory.isError && <p className="book-error" role="alert">Không kiểm tra được giá và phòng trống. <button type="button" onClick={() => void inventory.refetch()}>Thử lại</button></p>}
          <dl className="book-lines" aria-live="polite"><div className="book-line"><dt>Hạng phòng</dt><dd>{selected?.name || 'Chưa chọn hạng phòng'}</dd></div></dl>
          {selected && valid && !inventory.isFetching && !inventory.isError && !available && <p role="status" className="book-error">Hạng phòng đã chọn không còn phù hợp. Hãy đổi ngày, số khách hoặc hạng phòng.</p>}
          {roomId && valid && available && quote.isFetching && <p role="status">Đang lấy báo giá…</p>}
          {quote.isError && valid && available && <p role="alert" className="book-error">Không lấy được báo giá. <button type="button" onClick={() => void quote.refetch()}>Thử lại</button></p>}
          <button type="button" className="hotel-stay-continue book-cta" disabled={!selected || !currentQuote} onClick={() => {
            if (!currentQuote) return
            const checkout = { href: checkoutHref(hotelId, roomId, params), totalAmount: currentQuote.totalAmount, currency: currentQuote.currency }
            if (!session) {
              pendingCheckout.current = checkout
              setBookingOpen(false)
              setLoginPrompt(true)
              return
            }
            void navigate(checkout.href, { state: { totalAmount: checkout.totalAmount, currency: checkout.currency } })
          }}>Đặt phòng</button>
          <p className="book-note">{currentQuote ? 'Báo giá chưa giữ phòng. Bạn chưa bị trừ tiền.' : 'Chọn ngày, số khách và hạng phòng để nhận báo giá.'}</p>
          {currentQuote && <dl className="book-lines book-quote-lines">
            <div className="book-line"><dt>Tiền phòng</dt><dd>{money(currentQuote.roomSubtotalAmount, currentQuote.currency)}</dd></div>
            <div className="book-line"><dt>Phụ thu</dt><dd>{money(currentQuote.surchargeAmount, currentQuote.currency)}</dd></div>
            <div className="book-line"><dt>Giảm giá</dt><dd>−{money(currentQuote.discountAmount, currentQuote.currency)}</dd></div>
          </dl>}
          <div className="book-total"><span>Tổng cần thanh toán</span><strong>{currentQuote ? money(currentQuote.totalAmount, currentQuote.currency) : '—'}</strong></div>
        </div>
      </aside>
    </div>
    <div className="stay-booking-spacer" aria-hidden="true" />
    <div className="mobile-bar">
      <div className="mobile-bar-price"><strong>{currentQuote ? money(currentQuote.totalAmount, currentQuote.currency) : valid ? `${nights} đêm · Chọn hạng phòng` : 'Chọn ngày lưu trú'}</strong></div>
      <button type="button" aria-expanded={bookingOpen} aria-controls="stay-booking" onClick={event => openBooking(event.currentTarget)}>Đặt phòng</button>
    </div>
    {bookingOpen && <div className="booking-scrim" aria-hidden="true" onClick={closeBooking} />}
    <Modal title="Tiện ích khách sạn" open={amenitiesOpen} onCancel={() => setAmenitiesOpen(false)} footer={null}><ul className="hotel-stay-amenities hotel-amenities-modal">{hotel.amenities?.map(a => <li key={a.id}><HotelAmenityIcon code={a.code} name={a.name} /><span>{a.name}</span></li>)}</ul></Modal>
    <Modal className="checkout-login-prompt" title="Đăng nhập" open={loginPrompt} onCancel={() => setLoginPrompt(false)} footer={null} centered destroyOnHidden>
      <h2>Vui lòng đăng nhập để thanh toán</h2><p>Đăng nhập để tiếp tục đặt phòng của bạn.</p>
      <button type="button" className="checkout-login-primary" onClick={() => { setLoginPrompt(false); setAuthMode('login') }}>Đăng nhập ngay</button>
      <div className="checkout-login-switch">Chưa có tài khoản? <button type="button" onClick={() => { setLoginPrompt(false); setAuthMode('register') }}>Đăng ký</button></div>
    </Modal>
    <AuthModal isOpen={authMode !== null} initialMode={authMode ?? 'login'} onClose={() => setAuthMode(null)} variant="checkout" onSuccess={() => { const checkout = pendingCheckout.current; if (checkout) void navigate(checkout.href, { state: { totalAmount: checkout.totalAmount, currency: checkout.currency } }) }} />
  </div>
}
