import { useState } from 'react'
import { App, Button, Input, Modal } from 'antd'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useCurrentUser } from '@/features/auth'
import { ErrorState } from '@/shared/ui/ErrorState'
import { PageLoading } from '@/shared/ui/PageLoading'
import { rejectionSchema, reviewDate, reviewErrorMessage, type ReviewRequest } from '../model/review-request'
import { useReviewMutations, useReviewRequest } from '../hooks/use-review-requests'
import { ReviewSnapshotView } from './ReviewSnapshotView'
import { ReviewStatusTag } from './ReviewStatusTag'
import './review-requests.css'

export function ReviewRequestModal({ requestId, onClose }: { requestId: string | null; onClose: () => void }) {
  const query = useReviewRequest(requestId)
  const { decide } = useReviewMutations()
  return (
    <Modal
      centered
      open={Boolean(requestId)}
      title="Hồ sơ khách sạn đã gửi"
      onCancel={() => {
        if (!decide.isPending) onClose()
      }}
      closable={!decide.isPending}
      mask={{ closable: !decide.isPending }}
      footer={null}
      width="min(960px, calc(100vw - 32px))"
      destroyOnHidden
      className="review-request-modal"
      styles={{ body: { maxHeight: '78vh', overflowY: 'auto' } }}
    >
      {query.isPending ? (
        <PageLoading />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        query.data && (
          <ReviewDetail
            key={query.data.id}
            review={query.data}
            decide={decide}
            refreshing={query.isFetching}
            onClose={onClose}
          />
        )
      )}
    </Modal>
  )
}

function ReviewDetail({
  review,
  refreshing,
  onClose,
  decide,
}: {
  review: ReviewRequest
  refreshing: boolean
  onClose: () => void
  decide: ReturnType<typeof useReviewMutations>['decide']
}) {
  const { isAdmin } = useCurrentUser()
  const { message, modal } = App.useApp()
  const [rejecting, setRejecting] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const { control, handleSubmit, formState: { errors } } = useForm<{ reason: string }>({
    resolver: zodResolver(rejectionSchema),
    defaultValues: { reason: '' },
  })
  const canDecide = isAdmin && review.status === 'PENDING'

  const reject = async ({ reason }: { reason: string }) => {
    if (!canDecide || decide.isPending) return
    setSaveError(null)
    try {
      await decide.mutateAsync({ requestId: review.id, decision: 'reject', expectedVersion: review.version, reason })
      setRejecting(false)
      void message.success('Đã từ chối hồ sơ và gửi lý do cho Owner.')
    } catch (error) {
      setSaveError(reviewErrorMessage(error))
    }
  }

  const approve = () => {
    if (!canDecide || decide.isPending) return
    modal.confirm({
      title: 'Duyệt và mở bán khách sạn?',
      content: `Bạn đang duyệt hồ sơ đã gửi của “${review.snapshot.hotel.name}”. Khách sạn sẽ chuyển sang đang hoạt động nếu đủ điều kiện.`,
      okText: 'Duyệt và mở bán',
      cancelText: 'Quay lại',
      onOk: async () => {
        setSaveError(null)
        try {
          await decide.mutateAsync({ requestId: review.id, decision: 'approve', expectedVersion: review.version })
          void message.success('Đã duyệt hồ sơ. Khách sạn được mở bán.')
        } catch (error) {
          setSaveError(reviewErrorMessage(error))
        }
      },
    })
  }

  return (
    <div className="review-request-detail space-y-4 pt-2">
      {/* Clean Typographic Modal Sub-Header */}
      <div className="pb-4 border-b border-[#edf2f0] space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-bold text-[#12211d] m-0 break-words">
            {review.snapshot.hotel.name}
          </h2>
          <ReviewStatusTag status={review.status} />
        </div>
        <p className="text-xs text-[#5f736e] tabular-nums m-0">
          Gửi lúc {reviewDate(review.submittedAt)}
          {review.reviewedAt ? ` · Xét duyệt lúc ${reviewDate(review.reviewedAt)}` : ''}
          {' · Bản chụp chỉ đọc tại thời điểm gửi'}
        </p>
      </div>

      {review.status === 'REJECTED' && (
        <div className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#9b2c22]">
          <strong className="font-semibold">Lý do từ chối: </strong>
          <span className="whitespace-pre-wrap break-words">{review.reason}</span>
        </div>
      )}

      <ReviewSnapshotView snapshot={review.snapshot} />

      {saveError && (
        <div role="alert" className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#9b2c22]">
          <strong className="font-semibold">Chưa thể hoàn tất xét duyệt: </strong>
          <span>{saveError}</span>
        </div>
      )}

      <div className="review-decision-footer border-t border-[#dce7e3] pt-4">
        {canDecide && rejecting ? (
          <form className="space-y-3" onSubmit={handleSubmit(reject)}>
            <label className="block font-semibold" htmlFor="review-rejection-reason">
              Lý do từ chối <span className="text-red-700">*</span>
            </label>
            <Controller
              name="reason"
              control={control}
              render={({ field }) => (
                <Input.TextArea
                  {...field}
                  id="review-rejection-reason"
                  rows={4}
                  placeholder="Nêu rõ thông tin cần sửa hoặc bổ sung để Owner gửi lại hồ sơ."
                  disabled={decide.isPending}
                  aria-invalid={Boolean(errors.reason)}
                />
              )}
            />
            {errors.reason && (
              <p role="alert" className="text-red-700">
                {errors.reason.message}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button onClick={() => setRejecting(false)} disabled={decide.isPending}>
                Hủy từ chối
              </Button>
              <Button danger type="primary" htmlType="submit" loading={decide.isPending} disabled={refreshing}>
                Xác nhận từ chối
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap justify-end gap-2">
            <Button onClick={onClose} disabled={decide.isPending} className="!rounded-lg">
              Đóng hồ sơ
            </Button>
            {canDecide && (
              <>
                <Button danger onClick={() => setRejecting(true)} disabled={decide.isPending || refreshing} className="!rounded-lg">
                  Từ chối
                </Button>
                <Button
                  type="primary"
                  onClick={approve}
                  loading={decide.isPending}
                  disabled={refreshing}
                  className="!bg-[#0b5f53] hover:!bg-[#08473e] !rounded-lg"
                >
                  Duyệt và mở bán
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
