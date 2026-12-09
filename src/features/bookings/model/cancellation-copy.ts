import type { z } from 'zod'
import { cancellationPolicyLabel, formatVnDateTime } from '@/shared/lib/cancellation-policy'
import { cancellationQuoteSchema } from '../api/booking-api'
import { checkoutMoney } from './client-checkout'

export type CancellationQuote = z.infer<typeof cancellationQuoteSchema>

export interface CancellationDialogNotice {
  type: 'success' | 'info' | 'warning'
  title: string
  description: string
}

export interface CancellationDialogCopy {
  intro: string | null
  notice: CancellationDialogNotice | null
  freeDeadlinePassed: boolean
  partialDeadlinePassed: boolean
}

export function buildCancellationDialogCopy(
  data: CancellationQuote,
  nowMs = Date.now(),
): CancellationDialogCopy {
  const feeAmount = data.cancellationFeeAmount ?? 0
  const freeMs = data.freeCancellationUntil ? Date.parse(data.freeCancellationUntil) : Number.NaN
  const partialMs = data.partialRefundUntil ? Date.parse(data.partialRefundUntil) : Number.NaN

  const freeDeadlinePassed =
    Boolean(data.freeCancellationUntil)
    && ((Number.isFinite(freeMs) && freeMs <= nowMs) || (feeAmount > 0 && (data.refundPercent ?? 0) < 100))

  const partialDeadlinePassed =
    Boolean(data.partialRefundUntil)
    && ((Number.isFinite(partialMs) && partialMs <= nowMs) || (feeAmount > 0 && (data.refundPercent ?? 0) === 0))

  if (!data.canCancel) {
    return {
      intro: null,
      notice: {
        type: 'warning',
        title: 'Không thể hủy đơn trực tuyến',
        description: data.message,
      },
      freeDeadlinePassed,
      partialDeadlinePassed,
    }
  }

  if (data.refundAmount === 0 && feeAmount === 0) {
    return {
      intro: 'Đơn chưa thanh toán — bạn có thể hủy ngay mà không mất phí.',
      notice: null,
      freeDeadlinePassed,
      partialDeadlinePassed,
    }
  }

  const refundText = checkoutMoney(data.refundAmount, data.currency)

  if (data.refundAmount > 0 && data.refundPercent === 100) {
    return {
      intro: 'Bạn đang trong thời hạn hủy miễn phí 100%.',
      notice: {
        type: 'success',
        title: `Hoàn 100% (${refundText}) qua VNPay`,
        description:
          'Yêu cầu hoàn tiền về tài khoản/thẻ VNPay ban đầu sẽ được tạo ngay khi hủy. Bạn có thể theo dõi tiến độ tại mục Hoàn tiền của tôi.',
      },
      freeDeadlinePassed,
      partialDeadlinePassed,
    }
  }

  if (data.refundAmount > 0) {
    const percent = data.refundPercent ?? 0
    const feeText = checkoutMoney(feeAmount, data.currency)
    return {
      intro: `Bạn đang trong thời hạn hoàn tiền một phần (${percent}%).`,
      notice: {
        type: 'info',
        title: `Hoàn ${refundText} (${percent}%) qua VNPay`,
        description: `Phí hủy áp dụng là ${feeText}. Yêu cầu hoàn tiền về nguồn VNPay ban đầu sẽ được tạo ngay khi hủy và hiển thị tại mục Hoàn tiền của tôi.`,
      },
      freeDeadlinePassed,
      partialDeadlinePassed,
    }
  }

  const policyName = cancellationPolicyLabel(data.cancellationPolicy)
  let intro: string
  if (data.cancellationPolicy === 'NON_REFUNDABLE') {
    intro = 'Đơn này áp dụng gói Không hoàn tiền theo quy định của khách sạn.'
  } else if (data.partialRefundUntil) {
    intro = `Đơn đã qua mốc hoàn tiền (trước ${formatVnDateTime(data.partialRefundUntil)}) theo chính sách ${policyName}.`
  } else if (data.freeCancellationUntil) {
    intro = `Đơn đã qua mốc hủy miễn phí (trước ${formatVnDateTime(data.freeCancellationUntil)}) theo chính sách ${policyName}.`
  } else {
    intro = 'Đơn đã qua thời hạn hoàn tiền theo chính sách của khách sạn.'
  }

  return {
    intro,
    notice: {
      type: 'warning',
      title: 'Hủy đơn sẽ không được hoàn tiền (0 ₫)',
      description: `Nếu xác nhận hủy, phòng sẽ được giải phóng ngay và khoản thanh toán ${checkoutMoney(feeAmount, data.currency)} sẽ không được hoàn lại.`,
    },
    freeDeadlinePassed,
    partialDeadlinePassed,
  }
}
