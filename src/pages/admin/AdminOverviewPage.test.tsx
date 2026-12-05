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
})
