import type { ReactNode } from 'react'
import { Building2, CheckCircle2, Star } from 'lucide-react'
import type { PublicGuestReview } from '../api/guest-review-api'
import '../guest-reviews.css'

/** Extracts up to two uppercase monogram initials from a reviewer display name. */
function authorInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'KH'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function formatReviewDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
}

export function ReviewScore({ rating }: { rating: number }) {
  return (
    <span className="gr-score" aria-label={`Đánh giá ${rating} trên 5 sao`}>
      <span className="gr-stars" aria-hidden="true">
        {[1, 2, 3, 4, 5].map(star => (
          <Star
            key={star}
            size={14}
            className={star <= rating ? 'gr-star gr-star--filled' : 'gr-star gr-star--empty'}
            strokeWidth={1.75}
          />
        ))}
      </span>
      <strong>{rating}/5</strong>
    </span>
  )
}

export function GuestReviewCard({ review, children }: { review: PublicGuestReview; children?: ReactNode }) {
  return (
    <article className="gr-review" aria-label={`Đánh giá của ${review.authorDisplayName}`}>
      <header className="gr-review-heading">
        <span className="gr-avatar" aria-hidden="true">{authorInitials(review.authorDisplayName)}</span>
        <div className="gr-author-meta">
          <div className="gr-author-row">
            <strong>{review.authorDisplayName}</strong>
            <span className="gr-verified">
              <CheckCircle2 size={13} aria-hidden="true" />
              Đã lưu trú
            </span>
          </div>
          <div className="gr-meta-line">
            <ReviewScore rating={review.rating} />
            <span className="gr-meta-sep" aria-hidden="true">·</span>
            <time dateTime={review.createdAt}>{formatReviewDate(review.createdAt)}</time>
          </div>
        </div>
      </header>
      <p className="gr-content">{review.content}</p>
      {review.reply && (
        <section className="gr-owner-reply" aria-label="Phản hồi của khách sạn">
          <div className="gr-owner-reply-head">
            <span className="gr-owner-reply-title">
              <Building2 size={15} aria-hidden="true" />
              <strong>Phản hồi từ khách sạn</strong>
            </span>
            {review.repliedAt && <time dateTime={review.repliedAt}>{formatReviewDate(review.repliedAt)}</time>}
          </div>
          <p className="gr-content">{review.reply}</p>
        </section>
      )}
      {children}
    </article>
  )
}
