import { useState } from 'react'
import { SendOutlined } from '@ant-design/icons'
import { App, Button } from 'antd'
import { Link, useSearchParams } from 'react-router'
import { useCurrentUser } from '@/features/auth'
import { useHotelWorkspace } from '@/features/hotels'
import {
  useHotelPublishReadiness,
  ReviewRequestModal,
  ReviewRequestsList,
  ReviewStatusTag,
  reviewDate,
  reviewErrorMessage,
  useHotelReviewRequests,
  useReviewMutations,
} from '@/features/hotel-review-requests'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageLoading } from '@/shared/ui/PageLoading'
import { ErrorState } from '@/shared/ui/ErrorState'
import { EmptyState } from '@/shared/ui/EmptyState'

export function HotelReviewRequestsPage() {
  const { hotel, hotelId } = useHotelWorkspace()
  const { isAdmin, isOwner, currentUser } = useCurrentUser()
  const { modal, message } = App.useApp()
  const { submit } = useReviewMutations()
  const [page, setPage] = useState(0)
  const [params, setParams] = useSearchParams()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const latestQuery = useHotelReviewRequests(hotelId, 0, 1)
  const history = useHotelReviewRequests(hotelId, page, 10)
  const readiness = useHotelPublishReadiness(hotelId)
  const latest = latestQuery.data?.content[0]
  const pending = latest?.status === 'PENDING'
  const canSend = !isAdmin && isOwner && currentUser?.id === hotel?.ownerUserId && hotel?.status === 'DRAFT' && latest?.status !== 'APPROVED'
  const version = hotel?.version

  const send = () => {
    if (!readiness.data?.ready || !canSend || pending || submit.isPending || typeof version !== 'number') return
    modal.confirm({
      title: 'Gửi hồ sơ khách sạn để xét duyệt?',
      content: 'Hệ thống lưu bản chụp hồ sơ hiện tại. Bạn sẽ không thể sửa nội dung hồ sơ trong lúc chờ duyệt; giá theo ngày và nghiệp vụ vận hành vẫn do hệ thống quản lý riêng.',
      okText: 'Gửi hồ sơ',
      cancelText: 'Kiểm tra lại',
      onOk: async () => {
        setSubmitError(null)
        try {
          await submit.mutateAsync({ hotelId, expectedVersion: version })
          void message.success('Đã gửi hồ sơ. Vui lòng chờ quản trị viên xét duyệt.')
        } catch (error) {
          setSubmitError(reviewErrorMessage(error))
        }
      },
    })
  }

  if (!hotel) return null

  const statusMeta = latest?.status === 'APPROVED'
    ? {
        heading: 'Hồ sơ đã được phê duyệt',
        description: 'Bản chụp hồ sơ đã được duyệt. Kiểm tra trạng thái mở bán thực tế tại trang Tổng quan.',
      }
    : pending
      ? {
          heading: 'Hồ sơ đang chờ xét duyệt',
          description: 'Nội dung hồ sơ đang được khóa chỉnh sửa cho đến khi quản trị viên phản hồi.',
        }
      : latest?.status === 'REJECTED'
        ? {
            heading: 'Hồ sơ bị từ chối — cần bổ sung',
            description: 'Cập nhật lại thông tin theo lý do từ chối bên dưới và gửi lại hồ sơ.',
          }
        : {
            heading: 'Chưa gửi hồ sơ xét duyệt',
            description: 'Hoàn tất thông tin liên hệ, hạng phòng và phòng vật lý trước khi gửi xét duyệt.',
          }

  const totalSubmissions = history.data?.totalElements ?? 0

  return (
    <div className="review-management-page w-full max-w-6xl mx-auto space-y-6">
      <PageHeader
        kicker="HỒ SƠ CƠ SỞ"
        title="Gửi và theo dõi xét duyệt"
        description={`Theo dõi các lần gửi hồ sơ, kết quả phê duyệt và nội dung cần bổ sung cho ${hotel.name}.`}
      />

      {/* 1. Unified Status Panel */}
      <section className="rounded-xl border border-[#dce7e3] bg-white p-5 sm:p-6 space-y-4">
        {latestQuery.isPending ? (
          <PageLoading />
        ) : latestQuery.isError ? (
          <ErrorState error={latestQuery.error} onRetry={() => void latestQuery.refetch()} />
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-base sm:text-lg font-semibold text-[#12211d] m-0">
                    {statusMeta.heading}
                  </h2>
                  {latest && <ReviewStatusTag status={latest.status} />}
                </div>
                <p className="text-sm text-[#526760] m-0 leading-relaxed">
                  {statusMeta.description}
                </p>
                {latest && (
                  <p className="text-xs text-[#5f736e] tabular-nums m-0">
                    Gửi lúc {reviewDate(latest.submittedAt)}
                    {latest.reviewedAt ? ` · Xét duyệt lúc ${reviewDate(latest.reviewedAt)}` : ''}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {latest && (
                  <Button
                    onClick={() => setParams({ requestId: latest.id })}
                    className="!rounded-lg font-medium"
                  >
                    Xem bản chụp mới nhất
                  </Button>
                )}
                {canSend && !pending && (
                  <Button
                    type="primary"
                    icon={<SendOutlined />}
                    onClick={send}
                    loading={submit.isPending}
                    disabled={!readiness.data?.ready || readiness.isFetching || latestQuery.isFetching || typeof version !== 'number'}
                    className="enabled:!bg-[#0b5f53] enabled:hover:!bg-[#08473e] disabled:!bg-[#e5ecea] disabled:!text-[#5f736e] disabled:!border-[#cbd8d4] !rounded-lg font-medium"
                  >
                    {latest?.status === 'REJECTED' ? 'Gửi lại hồ sơ' : 'Gửi hồ sơ xét duyệt'}
                  </Button>
                )}
                {isAdmin && (
                  <Link to="/admin/hotel-review-requests">
                    <Button className="!rounded-lg font-medium">Danh sách xét duyệt toàn hệ thống</Button>
                  </Link>
                )}
              </div>
            </div>

            {latest?.status === 'REJECTED' && (
              <div className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#9b2c22]">
                <strong className="font-semibold">Lý do từ chối: </strong>
                <span className="whitespace-pre-wrap break-words">{latest.reason}</span>
              </div>
            )}

            {submitError && (
              <div role="alert" className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#9b2c22]">
                <strong className="font-semibold">Chưa gửi được hồ sơ: </strong>
                <span>{submitError}</span>
              </div>
            )}

            {!pending && hotel.status === 'DRAFT' && (
              <div className="pt-4 border-t border-[#edf2f0] space-y-3">
                {readiness.isPending ? (
                  <PageLoading />
                ) : readiness.isError ? (
                  <ErrorState error={readiness.error} onRetry={() => void readiness.refetch()} />
                ) : (
                  <>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                      <span className="font-semibold text-[#12211d]">
                        {readiness.data.ready ? 'Đủ điều kiện gửi hồ sơ' : 'Điều kiện cần bổ sung trước khi gửi'}
                      </span>
                      <span className="text-xs text-[#5f736e] tabular-nums">
                        Phòng đang phục vụ: <strong className="text-[#12211d]">{readiness.data.operationalRoomCount}</strong>
                      </span>
                    </div>

                    {readiness.data.unmetRequirements.length > 0 && (
                      <ul className="pl-5 list-disc m-0 space-y-1 text-xs text-[#9a3412]">
                        {readiness.data.unmetRequirements.map((item) => (
                          <li key={item.field}>{item.message}</li>
                        ))}
                      </ul>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#0b5f53]">
                      <Link to={`/hotels/${hotelId}/info`} className="hover:underline">
                        Thông tin &amp; liên hệ →
                      </Link>
                      <Link to={`/hotels/${hotelId}/rooms?tab=types`} className="hover:underline">
                        Hạng phòng →
                      </Link>
                      <Link to={`/hotels/${hotelId}/rooms`} className="hover:underline">
                        Phòng vật lý →
                      </Link>
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </section>

      {/* 2. Submission History */}
      <section className="space-y-3" aria-labelledby="review-history-heading">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="review-history-heading" className="text-base font-semibold text-[#12211d] m-0">
            Lịch sử xét duyệt
          </h2>
          {history.data && (
            <span className="text-xs text-[#5f736e] tabular-nums">{totalSubmissions} lần gửi</span>
          )}
        </div>

        <div className="rounded-xl border border-[#dce7e3] bg-white overflow-hidden">
          {history.isPending ? (
            <div className="p-5">
              <PageLoading />
            </div>
          ) : history.isError ? (
            <div className="p-5">
              <ErrorState error={history.error} onRetry={() => void history.refetch()} />
            </div>
          ) : history.data.content.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="Chưa gửi hồ sơ xét duyệt"
                description="Sau khi gửi, hồ sơ và kết quả xét duyệt sẽ được lưu tại đây."
              />
            </div>
          ) : (
            <ReviewRequestsList
              mode="single-hotel"
              rows={history.data.content}
              page={page}
              size={10}
              total={history.data.totalElements}
              onPageChange={setPage}
              onOpen={(id) => setParams({ requestId: id })}
            />
          )}
        </div>
      </section>

      {params.get('requestId') && (
        <ReviewRequestModal requestId={params.get('requestId')} onClose={() => setParams({})} />
      )}
    </div>
  )
}
