import { useState } from 'react'
import { Alert, Button, Pagination } from 'antd'
import { Star } from 'lucide-react'
import { errorMessage } from '@/shared/api/api-error'
import { PageLoading } from '@/shared/ui/PageLoading'
import { usePublicGuestReviews } from '../hooks/use-guest-reviews'
import { GuestReviewCard } from './GuestReviewCard'
import '../guest-reviews.css'

const ratingLevels = [5, 4, 3, 2, 1] as const

export function PublicGuestReviews({ hotelId }: { hotelId: string }) {
  return <PublicReviewList key={hotelId} hotelId={hotelId} />
}

function PublicReviewList({ hotelId }: { hotelId: string }) {
  const [page, setPage] = useState(0)
  const [rating, setRating] = useState<number>()
  const query = usePublicGuestReviews(hotelId, { page, size: 5, rating })
  const summary = query.data?.summary
  const ratingCountMap = new Map(summary?.ratingCounts.map(item => [item.rating, item.count]) ?? [])
  const formattedAvg =
    summary?.averageRating != null
      ? new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(summary.averageRating)
      : null
  const roundedStars = summary?.averageRating != null ? Math.round(summary.averageRating) : 0

  return (
    <div className="gr-public">
      <div className="gr-public-head">
        <h2 className="sec-title">Đánh giá từ khách lưu trú</h2>
        <p className="gr-help">Nhận xét từ người đặt đã hoàn thành lượt lưu trú.</p>
      </div>

      {summary && (
        summary.averageRating === null || summary.totalReviews === 0 ? (
          <p className="gr-summary" aria-live="polite">Chưa có đánh giá</p>
        ) : (
          <div className="gr-overview" aria-live="polite">
            <div className="gr-overview-score">
              <div className="gr-score-big">
                <strong>{formattedAvg}/5</strong>
              </div>
              <div className="gr-stars" aria-hidden="true">
                {[1, 2, 3, 4, 5].map(star => (
                  <Star
                    key={star}
                    size={16}
                    className={star <= roundedStars ? 'gr-star gr-star--filled' : 'gr-star gr-star--empty'}
                    strokeWidth={1.75}
                  />
                ))}
              </div>
              <span className="gr-score-count">{summary.totalReviews} đánh giá</span>
            </div>

            <ul className="gr-overview-bars" aria-label="Phân bổ điểm đánh giá">
              {ratingLevels.map(level => {
                const count = ratingCountMap.get(level) ?? 0
                const pct = summary.totalReviews > 0 ? Math.round((count / summary.totalReviews) * 100) : 0
                return (
                  <li key={level} className="gr-bar-row">
                    <span className="gr-bar-label">{level} sao</span>
                    <span className="gr-bar-track" aria-hidden="true">
                      <span className="gr-bar-fill" style={{ transform: `scaleX(${pct / 100})` }} />
                    </span>
                    <span className="gr-bar-count">{count}</span>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      )}

      <div className="gr-filter-bar" role="group" aria-label="Lọc theo điểm">
        <span className="gr-filter-label">Lọc theo điểm</span>
        <div className="gr-filter-pills">
          <button
            type="button"
            className="gr-filter-pill"
            aria-pressed={rating === undefined}
            onClick={() => {
              setRating(undefined)
              setPage(0)
            }}
          >
            Tất cả
          </button>
          {ratingLevels.map(value => {
            const count = ratingCountMap.get(value) ?? 0
            return (
              <button
                key={value}
                type="button"
                className="gr-filter-pill"
                aria-pressed={rating === value}
                onClick={() => {
                  setRating(value)
                  setPage(0)
                }}
              >
                {value} sao{summary && count > 0 ? ` (${count})` : ''}
              </button>
            )
          })}
        </div>
      </div>

      {query.isPending ? (
        <PageLoading />
      ) : query.isError ? (
        <Alert
          type="error"
          showIcon
          title="Chưa tải được đánh giá"
          description={errorMessage(query.error)}
          action={<Button onClick={() => void query.refetch()}>Thử lại</Button>}
        />
      ) : query.data.reviews.content.length ? (
        <>
          <div key={`${rating ?? 'all'}-${page}`} className={`gr-list${query.isFetching ? ' is-fetching' : ''}`}>
            {query.data.reviews.content.map(review => (
              <GuestReviewCard key={review.id} review={review} />
            ))}
          </div>
          <Pagination
            current={page + 1}
            pageSize={5}
            total={query.data.reviews.totalElements}
            showSizeChanger={false}
            onChange={value => setPage(value - 1)}
            hideOnSinglePage
          />
        </>
      ) : (
        <p key={`empty-${rating ?? 'all'}`} className="gr-empty">
          {rating ? 'Không có đánh giá với số sao đã chọn.' : 'Khách sạn chưa có đánh giá từ khách đã hoàn thành lưu trú.'}
        </p>
      )}
    </div>
  )
}
