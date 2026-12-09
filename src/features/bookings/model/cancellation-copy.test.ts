import { describe, expect, it } from 'vitest'
import { buildCancellationDialogCopy, type CancellationQuote } from './cancellation-copy'

const baseQuote: CancellationQuote = {
  canCancel: true,
  message: 'Hủy trong thời hạn miễn phí',
  expectedVersion: 1,
  refundAmount: 1_487_500,
  currency: 'VND',
  cutoff: '2026-12-10T14:00:00+07:00',
  cancellationPolicy: 'FLEXIBLE',
  refundPercent: 100,
  cancellationFeeAmount: 0,
  freeCancellationUntil: '2026-12-08T14:00:00+07:00',
  partialRefundUntil: null,
  refundChannel: 'VNPAY_ORIGINAL',
}

describe('buildCancellationDialogCopy', () => {
  it('returns clear warning notice without intro when booking cannot be cancelled online', () => {
    const copy = buildCancellationDialogCopy({
      ...baseQuote,
      canCancel: false,
      refundAmount: 0,
      refundPercent: 0,
      message: 'Chỉ được hủy đơn đã thanh toán trước giờ nhận phòng tiêu chuẩn.',
    }, Date.parse('2026-12-10T15:00:00+07:00'))

    expect(copy.intro).toBeNull()
    expect(copy.notice?.type).toBe('warning')
    expect(copy.notice?.title).toBe('Không thể hủy đơn trực tuyến')
    expect(copy.notice?.description).toBe('Chỉ được hủy đơn đã thanh toán trước giờ nhận phòng tiêu chuẩn.')
  })

  it('handles pending unpaid cancellation cleanly without an alert banner', () => {
    const copy = buildCancellationDialogCopy({
      ...baseQuote,
      refundAmount: 0,
      refundPercent: 0,
      cancellationFeeAmount: 0,
      freeCancellationUntil: '2026-12-09T14:00:00+07:00',
    }, Date.parse('2026-12-08T10:00:00+07:00'))

    expect(copy.intro).toContain('chưa thanh toán')
    expect(copy.notice).toBeNull()
    expect(copy.freeDeadlinePassed).toBe(false)
  })

  it('shows 100% free cancellation intro and success VNPay notice', () => {
    const copy = buildCancellationDialogCopy(baseQuote, Date.parse('2026-12-07T10:00:00+07:00'))

    expect(copy.intro).toBe('Bạn đang trong thời hạn hủy miễn phí 100%.')
    expect(copy.notice?.type).toBe('success')
    expect(copy.notice?.title).toContain('Hoàn 100%')
    expect(copy.notice?.description).toContain('Hoàn tiền của tôi')
    expect(copy.freeDeadlinePassed).toBe(false)
  })

  it('shows partial refund intro and info notice with cancellation fee', () => {
    const copy = buildCancellationDialogCopy({
      ...baseQuote,
      cancellationPolicy: 'MODERATE',
      refundAmount: 1_000_000,
      refundPercent: 50,
      cancellationFeeAmount: 1_000_000,
      freeCancellationUntil: '2026-12-03T14:00:00+07:00',
      partialRefundUntil: '2026-12-08T14:00:00+07:00',
    }, Date.parse('2026-12-05T10:00:00+07:00'))

    expect(copy.intro).toContain('hoàn tiền một phần (50%)')
    expect(copy.notice?.type).toBe('info')
    expect(copy.notice?.title).toContain('(50%)')
    expect(copy.notice?.description).toContain('Phí hủy áp dụng là')
    expect(copy.freeDeadlinePassed).toBe(true)
    expect(copy.partialDeadlinePassed).toBe(false)
  })

  it('explains past-deadline 0 VND refund under FLEXIBLE without duplicating the alert text', () => {
    const copy = buildCancellationDialogCopy({
      ...baseQuote,
      refundAmount: 0,
      refundPercent: 0,
      cancellationFeeAmount: 1_487_500,
      refundChannel: null,
    }, Date.parse('2026-12-09T10:00:00+07:00'))

    expect(copy.intro).toContain('đã qua mốc hủy miễn phí')
    expect(copy.intro).toContain('Linh hoạt')
    expect(copy.notice?.type).toBe('warning')
    expect(copy.notice?.title).toBe('Hủy đơn sẽ không được hoàn tiền (0 ₫)')
    expect(copy.notice?.description).toContain('1.487.500')
    expect(copy.intro).not.toBe(copy.notice?.description)
    expect(copy.freeDeadlinePassed).toBe(true)
  })

  it('explains NON_REFUNDABLE 0 VND refund clearly without referencing a passed free window', () => {
    const copy = buildCancellationDialogCopy({
      ...baseQuote,
      cancellationPolicy: 'NON_REFUNDABLE',
      refundAmount: 0,
      refundPercent: 0,
      cancellationFeeAmount: 2_337_500,
      freeCancellationUntil: null,
      partialRefundUntil: null,
      refundChannel: null,
    }, Date.parse('2026-12-09T10:00:00+07:00'))

    expect(copy.intro).toBe('Đơn này áp dụng gói Không hoàn tiền theo quy định của khách sạn.')
    expect(copy.notice?.type).toBe('warning')
    expect(copy.notice?.title).toBe('Hủy đơn sẽ không được hoàn tiền (0 ₫)')
    expect(copy.notice?.description).toContain('2.337.500')
    expect(copy.freeDeadlinePassed).toBe(false)
  })
})
