import { describe, expect, it, beforeEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AdminOverviewPage } from './AdminOverviewPage'
import { setSession } from '@/shared/api/session'

const adminTokens = {
  accessToken: 'overview-test-token',
  refreshToken: 'overview-test-refresh',
  expiresAt: '2026-11-05T10:00:00Z',
}

describe('AdminOverviewPage component', () => {
  beforeEach(() => {
    setSession(null)
  })

  it('renders overview header and admin operational links with truthful data boundaries', () => {
    setSession(adminTokens)
    const qc = new QueryClient()
    qc.setQueryData(['auth', 'current-user', 'overview-test-token'], {
      id: '88888888-8888-4888-8888-888888888888',
      email: 'lead.admin@stayhub.vn',
      fullName: 'Vũ Quản Trị Hệ Thống',
      phone: null,
      status: 'ACTIVE',
      emailVerified: true,
      version: 1,
      roles: ['ADMIN'],
    })

    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <QueryClientProvider client={qc}>
          <AdminOverviewPage />
        </QueryClientProvider>
      </MemoryRouter>,
    )

    // Heading & primary link
    expect(markup).toContain('Tổng quan')
    expect(markup).toContain('Theo dõi nhu cầu, doanh thu và vận hành StayHub trong một màn hình.')
    expect(markup).toContain('Quản lý tài khoản')
    expect(markup).toContain('href="/admin/users"')

    // Live verified user data & avatar link
    expect(markup).toContain('Vũ Quản Trị Hệ Thống')
    expect(markup).toContain('lead.admin@stayhub.vn')
    expect(markup).toContain('href="/admin/profile"')

    // Admin operational links & system status
    expect(markup).toContain('Xét duyệt khách sạn')
    expect(markup).toContain('href="/admin/hotel-review-requests"')
    expect(markup).toContain('Người dùng &amp; Phân quyền')
    expect(markup).toContain('Trạng thái máy chủ')
    expect(markup).toContain('href="/system-status"')
    expect(markup).toContain('Doanh thu &amp; hoa hồng')
    expect(markup).toContain('Cần xử lý ngay')
    expect(markup).toContain('Tình trạng mở bán theo cơ sở')
    expect(markup).not.toContain('Tỷ trọng phân chia doanh thu')
    expect(markup).not.toContain('Dòng tiền &amp; quy mô đặt phòng')
    expect(markup).not.toContain('<table')

    // Admin must NOT see owner-only vouchers quick link or technical jargon / mock data
    expect(markup).not.toContain('href="/vouchers"')
    expect(markup).not.toContain('Endpoint Actuator /health')
    expect(markup).not.toContain('NO_SHOW')
    expect(markup).not.toContain('Phiên demo')
    expect(markup).not.toContain('Dữ liệu minh họa')
    expect(markup).not.toContain('Chạy kiểm tra mô phỏng')
    qc.clear()
  })

  it('adapts overview for HOTEL_OWNER without exposing admin infrastructure or internal jargon', () => {
    setSession(adminTokens)
    const qc = new QueryClient()
    qc.setQueryData(['auth', 'current-user', 'overview-test-token'], {
      id: '99999999-9999-4999-8999-999999999999',
      email: 'owner@stayhub.vn',
      fullName: 'Chủ Khách Sạn',
      phone: null,
      status: 'ACTIVE',
      emailVerified: true,
      version: 1,
      roles: ['HOTEL_OWNER'],
    })

    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <QueryClientProvider client={qc}>
          <AdminOverviewPage />
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(markup).toContain('Chủ Khách Sạn')
    expect(markup).toContain('Quản lý khách sạn')
    expect(markup).toContain('href="/hotels"')
    expect(markup).toContain('Voucher &amp; Ưu đãi')
    expect(markup).toContain('href="/vouchers"')
    expect(markup).toContain('khách không đến')
    expect(markup).toContain('Hợp đồng &amp; Đối soát')

    expect(markup).not.toContain('Quản lý tài khoản')
    expect(markup).not.toContain('Người dùng &amp; Phân quyền')
    expect(markup).not.toContain('Trạng thái máy chủ')
    expect(markup).not.toContain('Spring Boot')
    expect(markup).not.toContain('NO_SHOW')
    expect(markup).not.toContain('Chạy kiểm tra mô phỏng')
    qc.clear()
  })

  it('renders live operational queue items, open complaints, and hotel sales status without finance charts', () => {
    const adminId = '88888888-8888-4888-8888-888888888888'
    setSession(adminTokens)
    const qc = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
    qc.setQueryData(['auth', 'current-user', 'overview-test-token'], {
      id: adminId,
      email: 'lead.admin@stayhub.vn',
      fullName: 'Vũ Quản Trị Hệ Thống',
      phone: null,
      status: 'ACTIVE',
      emailVerified: true,
      version: 1,
      roles: ['ADMIN'],
    })
    qc.setQueryData(['finance-dashboard', adminId], {
      bookingCount: 12,
      bookedAmount: 24000000,
      collectedAmount: 20000000,
      completedAmount: 18000000,
      platformAmount: 1800000,
      ownerAmount: 16200000,
      missingCommissionCount: 1,
      pendingRefundAmount: 500000,
      refundedAmount: 0,
      netCollectedAmount: 20000000,
      contracts: [],
      hotels: [
        {
          hotelId: '11111111-1111-4111-8111-111111111111',
          hotelName: 'Azerai Hương Giang Huế',
          contractStatus: 'EFFECTIVE',
          endsAt: '2027-01-01T00:00:00Z',
          acceptingBookings: true,
        },
        {
          hotelId: '22222222-2222-4222-8222-222222222222',
          hotelName: 'Khách sạn Tạm Ngưng',
          contractStatus: 'EXPIRED',
          endsAt: '2026-01-01T00:00:00Z',
          acceptingBookings: false,
        },
      ],
    })
    qc.setQueryData(
      ['hotel-review-requests', 'admin', { status: 'PENDING', page: 0, size: 4 }, 'overview-test-token'],
      {
        content: [
          {
            id: '33333333-3333-4333-8333-333333333333',
            hotelId: '44444444-4444-4444-8444-444444444444',
            hotelName: 'Sapa Boutique Pending',
            status: 'PENDING',
            submittedBy: adminId,
            submittedAt: '2026-12-05T10:00:00Z',
            reviewedBy: null,
            reviewedAt: null,
            reason: null,
            version: 0,
          },
        ],
        page: 0,
        size: 4,
        totalElements: 1,
        totalPages: 1,
      },
    )
    qc.setQueryData(
      ['managed-complaints', adminId, 'list', { page: 0, size: 4, status: 'OPEN', keyword: '' }],
      {
        content: [
          {
            complaint: {
              id: '55555555-5555-4555-8555-555555555555',
              bookingId: '66666666-6666-4666-8666-666666666666',
              hotelId: '11111111-1111-4111-8111-111111111111',
              category: 'BILLING',
              content: 'Cần kiểm tra hóa đơn phụ thu',
              status: 'OPEN',
              createdAt: '2026-12-06T09:00:00Z',
              updatedAt: '2026-12-06T09:00:00Z',
              version: 0,
              history: [],
            },
            hotelName: 'Azerai Hương Giang Huế',
            bookingCode: 'BK-2026-88',
            bookerName: 'Nguyễn Minh',
            bookerEmail: 'minh@example.com',
            bookerPhone: '0900000001',
          },
        ],
        page: 0,
        size: 4,
        totalElements: 1,
        totalPages: 1,
        first: true,
        last: true,
      },
    )

    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <QueryClientProvider client={qc}>
          <AdminOverviewPage />
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(markup).toContain('1/2')
    expect(markup).toContain('Sapa Boutique Pending')
    expect(markup).toContain('BK-2026-88')
    expect(markup).toContain('Azerai Hương Giang Huế')
    expect(markup).toContain('1 đơn hoàn thành chưa có dữ liệu hoa hồng')
    expect(markup).toContain('500.000')
    expect(markup).toContain('1.800.000')
    expect(markup).not.toContain('Tỷ trọng phân chia doanh thu')
    expect(markup).not.toContain('<table')
    qc.clear()
  })
})
