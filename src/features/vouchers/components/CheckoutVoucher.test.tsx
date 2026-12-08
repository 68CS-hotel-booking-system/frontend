import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { PublicVoucher } from '../api/voucher-api'
import { CheckoutVoucher } from './CheckoutVoucher'

const VOUCHERS: PublicVoucher[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    code: 'HN0115',
    name: 'Ưu đãi Phố Cổ 15%',
    discountType: 'PERCENT',
    discountValue: 15,
    maxDiscountAmount: 700000,
    minOrderAmount: 1000000,
    endsAt: '2027-02-01T00:00:00Z',
    remainingUses: 80,
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    code: 'VIP500K',
    name: 'Ưu đãi đơn lớn',
    discountType: 'FIXED',
    discountValue: 500000,
    maxDiscountAmount: null,
    minOrderAmount: 4000000,
    endsAt: '2027-02-01T00:00:00Z',
    remainingUses: 20,
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    code: 'SAVE100K',
    name: 'Giảm trực tiếp 100k',
    discountType: 'FIXED',
    discountValue: 100000,
    maxDiscountAmount: null,
    minOrderAmount: 500000,
    endsAt: '2027-02-01T00:00:00Z',
    remainingUses: 50,
  },
]

describe('CheckoutVoucher', () => {
  it('renders both eligible and not-yet-eligible vouchers with clear shortfall and best-savings sorting', () => {
    const html = renderToStaticMarkup(
      <CheckoutVoucher
        vouchers={VOUCHERS}
        roomSubtotalAmount={2240000}
        currency="VND"
        disabled={false}
        onApply={vi.fn()}
        onRemove={vi.fn()}
      />,
    )

    expect(html).toContain('2/3 phù hợp')
    expect(html).toContain('HN0115')
    expect(html).toContain('SAVE100K')
    expect(html).toContain('VIP500K')
    expect(html).toContain('Tiết kiệm nhất')
    expect(html).toContain('Thiếu 1.760.000')
    expect(html).toContain('Chưa đủ ĐK')

    // Highest savings eligible voucher (HN0115: 336k) comes before smaller eligible (SAVE100K: 100k),
    // and ineligible (VIP500K) is placed after eligible vouchers.
    expect(html.indexOf('HN0115')).toBeLessThan(html.indexOf('SAVE100K'))
    expect(html.indexOf('SAVE100K')).toBeLessThan(html.indexOf('VIP500K'))
  })

  it('shows applied banner and active pill when a voucher code is already applied', () => {
    const html = renderToStaticMarkup(
      <CheckoutVoucher
        vouchers={VOUCHERS}
        roomSubtotalAmount={2240000}
        currency="VND"
        appliedCode="HN0115"
        appliedDiscountAmount={336000}
        disabled={false}
        onApply={vi.fn()}
        onRemove={vi.fn()}
      />,
    )

    expect(html).toContain('Đang giảm 336.000')
    expect(html).toContain('Đang áp dụng')
    expect(html).toContain('Bỏ mã')
  })

  it('shows quiet fallback notice when hotel has no active public vouchers', () => {
    const html = renderToStaticMarkup(
      <CheckoutVoucher
        vouchers={[]}
        roomSubtotalAmount={2240000}
        currency="VND"
        disabled={false}
        onApply={vi.fn()}
        onRemove={vi.fn()}
      />,
    )

    expect(html).toContain('Khách sạn chưa mở mã ưu đãi công khai')
    expect(html).toContain('checkout-voucher-code')
  })
})
