import { reviewStatusLabels, type ReviewStatus } from '../model/review-request'

const STATUS_STYLE: Record<ReviewStatus, { badge: string; dot: string }> = {
  PENDING: {
    badge: 'bg-[#fffbeb] text-[#9a3412] border-[#fde68a]',
    dot: 'bg-[#d97706]',
  },
  APPROVED: {
    badge: 'bg-[#eef8f5] text-[#0b5f53] border-[#cfe5dd]',
    dot: 'bg-[#0f7a5f]',
  },
  REJECTED: {
    badge: 'bg-[#fef2f2] text-[#9b2c22] border-[#fecaca]',
    dot: 'bg-[#dc2626]',
  },
}

export function ReviewStatusTag({ status }: { status: ReviewStatus }) {
  const style = STATUS_STYLE[status]
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${style.badge}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`} aria-hidden="true" />
      <span>{reviewStatusLabels[status]}</span>
    </span>
  )
}
