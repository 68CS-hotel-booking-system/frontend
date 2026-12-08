import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Check, Tag } from 'lucide-react'
import { voucherCodeSchema, type PublicVoucher } from '../api/voucher-api'
import '../vouchers.css'

const schema = z.object({ code: voucherCodeSchema })

export interface CheckoutVoucherProps {
  vouchers?: PublicVoucher[]
  vouchersLoading?: boolean
  roomSubtotalAmount?: number
  currency?: string
  appliedCode?: string
  appliedDiscountAmount?: number
  errorText?: string
  disabled: boolean
  onApply: (code: string) => void | Promise<void>
  onRemove: () => void
}

interface EvaluatedVoucher {
  voucher: PublicVoucher
  applied: boolean
  eligible: boolean
  estimatedDiscount: number
  shortfall: number
}

function formatMoney(amount: number, currency = 'VND') {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)
}

function formatShortDate(iso: string) {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return ''
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }).format(parsed)
}

function evaluateVoucher(voucher: PublicVoucher, roomSubtotalAmount?: number, appliedCode?: string): EvaluatedVoucher {
  const applied = Boolean(appliedCode && appliedCode.trim().toUpperCase() === voucher.code.toUpperCase())
  if (roomSubtotalAmount === undefined) {
    return { voucher, applied, eligible: true, estimatedDiscount: 0, shortfall: 0 }
  }
  const eligible = roomSubtotalAmount >= voucher.minOrderAmount && roomSubtotalAmount > 1
  if (!eligible) {
    return {
      voucher,
      applied,
      eligible: false,
      estimatedDiscount: 0,
      shortfall: Math.max(0, voucher.minOrderAmount - roomSubtotalAmount),
    }
  }
  const raw = voucher.discountType === 'PERCENT'
    ? Math.floor((roomSubtotalAmount * voucher.discountValue) / 100)
    : voucher.discountValue
  const capped = voucher.maxDiscountAmount !== null ? Math.min(raw, voucher.maxDiscountAmount) : raw
  const estimatedDiscount = Math.max(0, Math.min(capped, roomSubtotalAmount - 1))
  return { voucher, applied, eligible: estimatedDiscount > 0, estimatedDiscount, shortfall: 0 }
}

export function CheckoutVoucher({
  vouchers,
  vouchersLoading = false,
  roomSubtotalAmount,
  currency = 'VND',
  appliedCode,
  appliedDiscountAmount,
  errorText,
  disabled,
  onApply,
  onRemove,
}: CheckoutVoucherProps) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<{ code: string }>({
    resolver: zodResolver(schema),
    defaultValues: { code: '' },
  })

  const evaluated = (vouchers ?? [])
    .map(voucher => evaluateVoucher(voucher, roomSubtotalAmount, appliedCode))
    .sort((a, b) => {
      if (a.applied !== b.applied) return a.applied ? -1 : 1
      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1
      if (a.eligible && b.eligible) {
        if (b.estimatedDiscount !== a.estimatedDiscount) return b.estimatedDiscount - a.estimatedDiscount
        return a.voucher.minOrderAmount - b.voucher.minOrderAmount
      }
      if (a.shortfall !== b.shortfall) return a.shortfall - b.shortfall
      return a.voucher.minOrderAmount - b.voucher.minOrderAmount
    })

  const eligibleCount = evaluated.filter(item => item.eligible).length
  const bestEligibleId = eligibleCount >= 2 ? evaluated.find(item => item.eligible)?.voucher.id : undefined

  return (
    <section className="checkout-voucher" aria-label="Mã giảm giá">
      <div className="checkout-voucher-head">
        <h2>Mã giảm giá</h2>
        {vouchers && vouchers.length > 0 && (
          <span className="checkout-voucher-count">
            {roomSubtotalAmount !== undefined
              ? `${eligibleCount}/${vouchers.length} phù hợp`
              : `${vouchers.length} ưu đãi`}
          </span>
        )}
      </div>

      {appliedCode ? (
        <div className="checkout-voucher-applied" role="status">
          <div className="checkout-voucher-applied-copy">
            <span className="checkout-voucher-applied-icon" aria-hidden="true">
              <Tag size={15} strokeWidth={2} />
            </span>
            <div>
              <strong>{appliedCode}</strong>
              <span>
                {appliedDiscountAmount && appliedDiscountAmount > 0
                  ? `Đang giảm ${formatMoney(appliedDiscountAmount, currency)}`
                  : 'Đã áp dụng cho đơn này'}
              </span>
            </div>
          </div>
          <button type="button" className="checkout-voucher-remove" disabled={disabled} onClick={onRemove}>
            Bỏ mã
          </button>
        </div>
      ) : (
        <form
          className="checkout-voucher-form"
          onSubmit={handleSubmit(values => {
            onApply(values.code)
            reset()
          })}
        >
          <label htmlFor="checkout-voucher-code">Nhập mã ưu đãi của khách sạn</label>
          <div className="checkout-voucher-input">
            <input
              id="checkout-voucher-code"
              {...register('code')}
              placeholder="Ví dụ: HN0115"
              autoComplete="off"
              maxLength={30}
              disabled={disabled}
              aria-invalid={Boolean(errors.code)}
            />
            <button type="submit" className="checkout-voucher-submit" disabled={disabled}>
              Áp dụng
            </button>
          </div>
          {(errors.code || errorText) && (
            <p role="alert" className="checkout-voucher-error">
              {errors.code?.message ?? errorText}
            </p>
          )}
        </form>
      )}

      {vouchersLoading && (
        <div className="checkout-voucher-skeletons" role="status" aria-label="Đang tải mã giảm giá">
          <div className="checkout-voucher-skeleton" />
          <div className="checkout-voucher-skeleton" />
        </div>
      )}

      {!vouchersLoading && evaluated.length > 0 && (
        <div className="checkout-voucher-offers" role="list" aria-label="Danh sách mã giảm giá hiện có">
          {evaluated.map(({ voucher, applied, eligible, estimatedDiscount, shortfall }) => {
            const headline = voucher.discountType === 'PERCENT'
              ? `Giảm ${voucher.discountValue}%${voucher.maxDiscountAmount !== null ? ` · tối đa ${formatMoney(voucher.maxDiscountAmount, currency)}` : ''}`
              : `Giảm ${formatMoney(voucher.discountValue, currency)}`
            const expiryText = formatShortDate(voucher.endsAt)
            const conditionText = voucher.minOrderAmount > 0
              ? `Đơn từ ${formatMoney(voucher.minOrderAmount, currency)}`
              : 'Áp dụng cho mọi đơn'
            const isBest = bestEligibleId === voucher.id

            return (
              <article
                key={voucher.id}
                role="listitem"
                className={`checkout-voucher-card${applied ? ' is-applied' : ''}${!eligible ? ' is-ineligible' : ''}`}
              >
                <div className="checkout-voucher-card-top">
                  <div className="checkout-voucher-badges">
                    <span className="checkout-voucher-code-pill">{voucher.code}</span>
                    {isBest && <span className="checkout-voucher-best-pill">Tiết kiệm nhất</span>}
                  </div>
                  <strong className="checkout-voucher-headline">{headline}</strong>
                </div>

                <p className="checkout-voucher-name">{voucher.name}</p>
                <p className="checkout-voucher-meta">
                  {conditionText}
                  {expiryText ? ` · HSD ${expiryText}` : ''}
                </p>

                <div className="checkout-voucher-card-foot">
                  {applied ? (
                    <>
                      <span className="checkout-voucher-status is-applied">
                        <Check size={14} strokeWidth={2.2} aria-hidden="true" />
                        Đang áp dụng
                      </span>
                      <button
                        type="button"
                        className="checkout-voucher-pick is-applied"
                        disabled={disabled}
                        onClick={onRemove}
                      >
                        Bỏ mã
                      </button>
                    </>
                  ) : eligible ? (
                    <>
                      <span className="checkout-voucher-status is-eligible">
                        {roomSubtotalAmount !== undefined && estimatedDiscount > 0
                          ? `Tiết kiệm ${formatMoney(estimatedDiscount, currency)}`
                          : 'Đủ điều kiện áp dụng'}
                      </span>
                      <button
                        type="button"
                        className="checkout-voucher-pick"
                        disabled={disabled}
                        onClick={() => onApply(voucher.code)}
                      >
                        Áp dụng
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="checkout-voucher-status is-ineligible">
                        Thiếu {formatMoney(shortfall, currency)} tiền phòng
                      </span>
                      <button
                        type="button"
                        className="checkout-voucher-pick"
                        disabled
                        aria-disabled="true"
                      >
                        Chưa đủ ĐK
                      </button>
                    </>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {!vouchersLoading && vouchers && vouchers.length === 0 && !appliedCode && (
        <p className="checkout-voucher-empty">Khách sạn chưa mở mã ưu đãi công khai. Bạn vẫn có thể nhập mã riêng nếu có.</p>
      )}
    </section>
  )
}
