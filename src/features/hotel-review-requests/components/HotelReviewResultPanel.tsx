import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons'
import { Link } from 'react-router'
import { ErrorState } from '@/shared/ui/ErrorState'
import { PageLoading } from '@/shared/ui/PageLoading'
import { useHotelReviewRequests } from '../hooks/use-review-requests'
import { reviewDate } from '../model/review-request'
import { ReviewStatusTag } from './ReviewStatusTag'

export function HotelReviewResultPanel({ hotelId, isAdmin = false }: { hotelId: string; isAdmin?: boolean }) {
  const query = useHotelReviewRequests(hotelId, 0, 1)
  const review = query.data?.content[0]
  const titles = {
    PENDING: 'Hồ sơ đang chờ duyệt',
    APPROVED: 'Hồ sơ đã được duyệt',
    REJECTED: 'Hồ sơ bị từ chối — cần bổ sung',
  }

  const statusTone =
    review?.status === 'REJECTED'
      ? {
          box: 'border-[#f2c9bd] bg-[#fff5f3]',
          iconWrap: 'bg-[#fee2e2] text-[#9b2c22]',
          icon: <CloseCircleOutlined />,
        }
      : review?.status === 'APPROVED'
        ? {
            box: 'border-[#cde9dc] bg-[#f7fbf9]',
            iconWrap: 'bg-[#eaf6f1] text-[#0f7a5f]',
            icon: <CheckCircleOutlined />,
          }
        : review?.status === 'PENDING'
          ? {
              box: 'border-[#fde68a] bg-[#fffbeb]',
              iconWrap: 'bg-[#fef3c7] text-[#946412]',
              icon: <ClockCircleOutlined />,
            }
          : {
              box: 'border-[#cfe5dd] bg-[#f4faf8]',
              iconWrap: 'bg-[#eef8f5] text-[#0b5f53]',
              icon: <InfoCircleOutlined />,
            }

  const calloutTitle = review ? titles[review.status] : 'Bạn chưa gửi hồ sơ xét duyệt'

  return (
    <section
      aria-label="Kết quả hồ sơ xét duyệt"
      className="rounded-2xl border border-[#dce7e3] bg-white p-5 shadow-2xs space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h2 className="hotel-ov-card-title">Kết quả hồ sơ xét duyệt</h2>
        {review && <ReviewStatusTag status={review.status} />}
      </div>

      {query.isPending ? (
        <PageLoading />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <>
          <div className={`rounded-xl border p-3.5 flex items-start gap-3 ${statusTone.box}`}>
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 mt-0.5 ${statusTone.iconWrap}`}
              aria-hidden="true"
            >
              {statusTone.icon}
            </span>
            <div className="min-w-0">
              <p className="m-0 text-sm font-bold text-[#12211d]">{calloutTitle}</p>
              <p className="m-0 mt-1 text-xs text-[#344a44] leading-relaxed">
                {review?.status === 'REJECTED' ? (
                  <span className="whitespace-pre-wrap break-words">
                    <strong>Lý do: </strong>
                    {review.reason}
                  </span>
                ) : review?.status === 'PENDING' ? (
                  'Nội dung đang khóa chỉnh sửa. Kết quả sẽ được cập nhật tại đây sau khi quản trị viên xét duyệt.'
                ) : review?.status === 'APPROVED' ? (
                  'Hồ sơ đã được phê duyệt. Trạng thái hoạt động hiện tại của khách sạn được hiển thị riêng.'
                ) : (
                  'Hoàn tất thông tin khách sạn, hạng phòng và phòng đang phục vụ, sau đó gửi hồ sơ.'
                )}
              </p>
            </div>
          </div>

          {review && (
            <p className="text-xs text-[#526760] m-0 tabular-nums">
              Gửi lúc {reviewDate(review.submittedAt)}
              {review.reviewedAt ? ` · Xét duyệt lúc ${reviewDate(review.reviewedAt)}` : ''}
            </p>
          )}

          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              to={`/hotels/${hotelId}/review-requests${review ? `?requestId=${review.id}` : ''}`}
              className="hotel-ov-btn-secondary"
            >
              {review ? 'Xem hồ sơ đã gửi' : 'Xem hướng dẫn gửi hồ sơ'}
            </Link>
            {!isAdmin && review?.status === 'REJECTED' && (
              <Link to={`/hotels/${hotelId}/info`} className="hotel-ov-btn-primary">
                Sửa hồ sơ
              </Link>
            )}
            {!isAdmin && (!review || review.status === 'REJECTED') && (
              <Link
                to={`/hotels/${hotelId}/review-requests`}
                className={review ? 'hotel-ov-btn-secondary' : 'hotel-ov-btn-primary'}
              >
                {review ? 'Kiểm tra và gửi lại' : 'Kiểm tra và gửi hồ sơ'}
              </Link>
            )}
          </div>
        </>
      )}
    </section>
  )
}
