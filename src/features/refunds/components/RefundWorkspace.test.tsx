import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { setSession } from '@/shared/api/session'
import type { Refund } from '../api/refund-api'
import { RefundDetail, RefundWorkspace } from './RefundWorkspace'

const id = '11111111-1111-4111-8111-111111111111'
const identity = '22222222-2222-4222-8222-222222222222'

const baseRefund: Refund = {
  id,
  paymentId: id,
  bookingId: id,
  hotelId: id,
  bookingCode: 'BK-20261209-TEST',
  hotelName: "L'Opera Hàng Bông",
  bookerName: 'Nguyễn Hải Đăng',
  bookerEmail: 'khach1@hotelbooking.id.vn',
  bookerPhone: '+84912345601',
  amount: 2186250,
  currency: 'VND',
  reason: 'CUSTOMER_CANCELLATION',
  customerNote: null,
  status: 'PENDING',
  settlementReference: null,
  note: null,
  refundChannel: 'VNPAY_ORIGINAL',
  originalTransactionNo: '15754527',
  originalPaidAt: '2026-12-09T12:29:59+07:00',
  createdAt: '2026-12-09T12:30:10+07:00',
  updatedAt: '2026-12-09T12:30:10+07:00',
  completedAt: null,
  version: 0,
  canProcess: true,
  canTriggerVnpayRefund: true,
  history: [],
}

afterEach(() => {
  setSession(null)
})

function setupClient(refund: Refund) {
  setSession({ accessToken: `tok-${identity}`, expiresAt: '2099-01-01T00:00:00Z', userId: identity })
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  const listParams = { page: 0, size: 10, status: undefined, keyword: '', bookingId: undefined }
  client.setQueryData(['refunds', identity, true, 'list', listParams], {
    content: [refund],
    page: 0,
    size: 10,
    totalElements: 1,
    totalPages: 1,
    first: true,
    last: true,
  })
  client.setQueryData(['refunds', identity, true, 'detail', id], refund)
  return client
}

describe('RefundWorkspace & RefundDetail', () => {
  it('renders concise management header and refund list', () => {
    const client = setupClient(baseRefund)
    const html = renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <RefundWorkspace management />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(html).toContain('Quản lý hoàn tiền')
    expect(html).toContain('Theo dõi và xác nhận hoàn tiền cho các đơn hủy.')
    expect(html).toContain('BK-20261209-TEST')
    expect(html).toContain("L&#x27;Opera Hàng Bông")
  })

  it('renders compact order info and single confirm button for admin without VNPay auto-refund UI', () => {
    const client = setupClient(baseRefund)
    const html = renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <RefundDetail id={id} management />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(html).toContain('BK-20261209-TEST')
    expect(html).toContain('Nguyễn Hải Đăng')
    expect(html).toContain('+84912345601')
    expect(html).toContain('15754527')
    expect(html).toContain('Xác nhận đã hoàn tiền')
    expect(html).not.toContain('Hoàn tiền tự động qua VNPay')
    expect(html).not.toContain('Gửi lệnh hoàn qua VNPay')
    expect(html).not.toContain('Bắt đầu xử lý')
  })

  it('shows concise waiting notice instead of confirm button when user cannot process', () => {
    const client = setupClient({ ...baseRefund, canProcess: false })
    const html = renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <RefundDetail id={id} management />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(html).toContain('Chờ Admin xác nhận hoàn tiền')
    expect(html).not.toContain('Xác nhận đã hoàn tiền')
  })
})
