import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import type { SearchHotel } from '../api/search-api'
import { useCover } from '../hooks/use-public-discovery'
import { listingDetailHref, type ListingStay } from '../model/client-listing-search'
import { formatCurrencyAmount } from '@/shared/lib/format'
import { ClientReferenceIcon } from './ClientReferenceIcon'

export function ClientListingCard({ hotel, stay, saved, onToggleSaved, headingLevel = 'h2', eager = false }: {
  hotel: SearchHotel
  stay: ListingStay
  saved: boolean
  onToggleSaved: () => void
  headingLevel?: 'h2' | 'h3'
  eager?: boolean
}) {
  const cover = useCover(hotel.coverImage?.mediaId)
  const [failed, setFailed] = useState<string | null>(null)
  const url = cover.data?.url
  const loading = Boolean(hotel.coverImage) && cover.isPending
  const href = listingDetailHref(hotel.id, stay)
  const { pathname, search, hash } = useLocation()
  const returnState = { listingReturn: pathname + search + hash }
  const currency = hotel.currency || 'VND'
  const total = stay.checkIn && stay.checkOut ? hotel.totalPrice : null
  const nights = (Date.parse(stay.checkOut) - Date.parse(stay.checkIn)) / 86400000
  const validNights = Number.isFinite(nights) && nights > 0
  const CardHeading = headingLevel
  return <article className="ref-stay" role="listitem">
    <div className="ref-stay-photo"><Link className="ref-stay-photo-link" to={href} state={returnState} viewTransition tabIndex={-1} aria-hidden="true">
      {url && url !== failed ? <img className="ref-stay-image" src={url} alt={hotel.name} width={1200} height={900} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(url)} /> : <div className={`ref-photo-fallback${loading ? ' ref-skeleton' : ''}`}>{!loading && <><ClientReferenceIcon name="home" size={32} /><span>{hotel.coverImage ? 'Không thể tải ảnh' : 'Chưa có ảnh'}</span></>}</div>}
    </Link>
      {!loading && (!url || url === failed) && hotel.coverImage && <button type="button" className="ref-image-retry" onClick={() => { setFailed(null); void cover.refetch() }}>Thử lại</button>}
      <button type="button" className={`ref-heart${saved ? ' ref-is-on' : ''}`} aria-label={`${saved ? 'Bỏ lưu' : 'Lưu'} ${hotel.name}`} aria-pressed={saved} onClick={onToggleSaved}><ClientReferenceIcon name="heart" /></button>
    </div>
    <div className="ref-stay-body">
      <div className="ref-stay-name-row"><CardHeading className="ref-stay-name"><Link to={href} state={returnState} viewTransition>{hotel.name}</Link></CardHeading>{hotel.starRating != null && hotel.starRating > 0 && <span className="ref-stay-rating" aria-label={`Tiêu chuẩn ${hotel.starRating} sao`}><ClientReferenceIcon name="star" size={13} />{hotel.starRating} sao</span>}</div>
      <p className="ref-stay-meta">{hotel.address || hotel.city.name}</p>
      {hotel.address && <p className="ref-stay-meta">{hotel.city.name}</p>}
      <p className="ref-stay-price">{hotel.minNightlyPrice != null ? <><strong>{formatCurrencyAmount(hotel.minNightlyPrice, currency)}</strong><span className="ref-stay-per"> / đêm</span></> : total != null ? <><strong>{formatCurrencyAmount(total, currency)}</strong><span className="ref-stay-per"> / kỳ ở</span></> : <span className="ref-stay-per">Chọn ngày để xem giá</span>}</p>
      {total != null && validNights && <p className="ref-stay-meta">Tổng {formatCurrencyAmount(total, currency)} cho {nights} đêm</p>}
    </div>
  </article>
}

export function ClientListingSkeleton() {
  return <div className="ref-stay" aria-hidden="true"><div className="ref-stay-photo ref-skeleton ref-skeleton-media" /><div className="ref-skeleton ref-skeleton-line" /><div className="ref-skeleton ref-skeleton-line ref-skeleton-short" /></div>
}
