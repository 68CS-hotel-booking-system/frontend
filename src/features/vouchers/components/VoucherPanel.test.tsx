import { beforeEach, describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { hotelManagementKeys } from '@/features/hotels/hooks/hotel-query-keys'
import { setSession } from '@/shared/api/session'
import { VouchersPage } from '@/pages/management/VouchersPage'
import { VoucherPanel } from './VoucherPanel'

const voucherTokens = {
  accessToken: 'voucher-test-token',
  refreshToken: 'voucher-test-refresh',
  expiresAt: '2026-12-10T10:00:00Z',
}

const HOTEL_ID = '11111111-1111-4111-8111-111111111111'

describe('VoucherPanel & VouchersPage components', () => {
  beforeEach(() => {
    setSession(null)
  })

  it('renders empty state with hotel context and primary create CTA', () => {
    setSession(voucherTokens)
    const qc = new QueryClient()
    qc.setQueryData(['vouchers', voucherTokens.accessToken, HOTEL_ID, 0], {
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    })

    const html = renderToStaticMarkup(
      <MemoryRouter>
        <QueryClientProvider client={qc}>
          <VoucherPanel hotelId={HOTEL_ID} hotelName="thai binh" />
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(html).toContain('Danh sách mã giảm giá')
    expect(html).toContain('Chưa có mã giảm giá')
    expect(html).toContain('thai binh')
    expect(html).toContain('Tạo voucher đầu tiên')
    expect(html).toContain('Quy tắc giữ lượt &amp; hoàn lượt sử dụng')
    qc.clear()
  })

  it('renders voucher rows with semantic statuses, copy button, progress bar, and expired disablement', () => {
    setSession(voucherTokens)
    const qc = new QueryClient()
    qc.setQueryData(['vouchers', voucherTokens.accessToken, HOTEL_ID, 0], {
      content: [
        {
          id: 'aaaa1111-1111-4111-8111-111111111111',
          hotelId: HOTEL_ID,
          code: 'HE2026',
          name: 'Ưu đãi mùa hè',
          discountType: 'PERCENT',
          discountValue: 15,
          maxDiscountAmount: 200000,
          minOrderAmount: 500000,
          startsAt: '2026-06-01T00:00:00Z',
          endsAt: '2026-08-31T23:59:00Z',
          usageLimit: 100,
          occupiedUses: 12,
          enabled: true,
          status: 'ACTIVE',
          version: 1,
        },
        {
          id: 'bbbb2222-2222-4222-8222-222222222222',
          hotelId: HOTEL_ID,
          code: 'TETOLD',
          name: 'Khuyến mãi Tết cũ',
          discountType: 'FIXED',
          discountValue: 100000,
          maxDiscountAmount: null,
          minOrderAmount: 0,
          startsAt: '2025-01-01T00:00:00Z',
          endsAt: '2025-02-01T00:00:00Z',
          usageLimit: 50,
          occupiedUses: 50,
          enabled: false,
          status: 'EXPIRED',
          version: 2,
        },
      ],
      page: 0,
      size: 10,
      totalElements: 2,
      totalPages: 1,
      first: true,
      last: true,
    })

    const html = renderToStaticMarkup(
      <MemoryRouter>
        <QueryClientProvider client={qc}>
          <VoucherPanel hotelId={HOTEL_ID} hotelName="thai binh" />
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(html).toContain('HE2026')
    expect(html).toContain('Ưu đãi mùa hè')
    expect(html).toContain('Sao chép mã')
    expect(html).toContain('Đang áp dụng')
    expect(html).toContain('12 / 100')
    expect(html).toContain('role="progressbar"')
    expect(html).toContain('TETOLD')
    expect(html).toContain('Hết hạn')
    expect(html).toContain('Không giới hạn')
    expect(html).toContain('disabled=""')
    qc.clear()
  })

  it('guards ADMIN and renders full-width hotel selector + panel for HOTEL_OWNER', () => {
    setSession(voucherTokens)
    const adminQc = new QueryClient()
    adminQc.setQueryData(['auth', 'current-user', voucherTokens.accessToken], {
      id: '99999999-9999-4999-8999-999999999999',
      email: 'admin@stayhub.vn',
      fullName: 'Admin',
      phone: null,
      status: 'ACTIVE',
      emailVerified: true,
      version: 1,
      roles: ['ADMIN'],
    })

    const adminHtml = renderToStaticMarkup(
      <MemoryRouter>
        <QueryClientProvider client={adminQc}>
          <VouchersPage />
        </QueryClientProvider>
      </MemoryRouter>,
    )
    expect(adminHtml).toContain('Voucher chỉ dành cho chủ khách sạn.')
    adminQc.clear()

    const ownerQc = new QueryClient()
    ownerQc.setQueryData(['auth', 'current-user', voucherTokens.accessToken], {
      id: '88888888-8888-4888-8888-888888888888',
      email: 'owner@stayhub.vn',
      fullName: 'Chủ khách sạn',
      phone: null,
      status: 'ACTIVE',
      emailVerified: true,
      version: 1,
      roles: ['HOTEL_OWNER'],
    })
    ownerQc.setQueryData(
      hotelManagementKeys.list('api', { page: 0, size: 50, ownerId: undefined }, voucherTokens.accessToken),
      {
        content: [
          {
            id: HOTEL_ID,
            ownerUserId: '88888888-8888-4888-8888-888888888888',
            cityId: '33333333-3333-4333-8333-333333333333',
            cityName: 'Hà Nội',
            name: 'thai binh',
            slug: 'thai-binh',
            address: 'hoàng mai',
            starRating: 4,
            checkInTime: '14:00',
            checkOutTime: '12:00',
            status: 'ACTIVE',
            updatedAt: '2026-12-01T10:00:00Z',
          },
        ],
        page: 0,
        size: 50,
        totalElements: 1,
        totalPages: 1,
        first: true,
        last: true,
      },
    )
    ownerQc.setQueryData(['vouchers', voucherTokens.accessToken, HOTEL_ID, 0], {
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    })

    const ownerHtml = renderToStaticMarkup(
      <MemoryRouter>
        <QueryClientProvider client={ownerQc}>
          <VouchersPage />
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(ownerHtml).toContain('Voucher &amp; Ưu đãi')
    expect(ownerHtml).toContain('Tạo voucher mới')
    expect(ownerHtml).toContain('Cơ sở lưu trú đang quản lý')
    expect(ownerHtml).toContain('thai binh')
    expect(ownerHtml).toContain('Chưa có mã giảm giá')
    ownerQc.clear()
  })
})
