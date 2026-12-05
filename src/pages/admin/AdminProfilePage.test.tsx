import { beforeEach, describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { setSession } from '@/shared/api/session'
import { hotelManagementKeys } from '@/features/hotels/hooks/hotel-query-keys'
import { AdminProfilePage } from './AdminProfilePage'

const portalTokens = {
  accessToken: 'portal-profile-test-token',
  refreshToken: 'portal-profile-test-refresh',
  expiresAt: '2026-12-10T10:00:00Z',
}

function createTestQueryClient(
  roles: string[],
  overrides: Partial<{ fullName: string; email: string; phone: string | null }> = {},
) {
  const qc = new QueryClient()
  qc.setQueryData(['auth', 'current-user', portalTokens.accessToken], {
    id: '11111111-1111-4111-8111-111111111111',
    email: overrides.email ?? 'owner@stayhub.vn',
    fullName: overrides.fullName ?? 'Nguyễn Thành Đạt',
    phone: overrides.phone === undefined ? '+84901234567' : overrides.phone,
    status: 'ACTIVE',
    emailVerified: true,
    version: 3,
    roles,
  })
  qc.setQueryData(
    hotelManagementKeys.list('api', { page: 0, size: 5, ownerId: undefined }, portalTokens.accessToken),
    {
      content: [
        {
          id: '22222222-2222-4222-8222-222222222222',
          ownerUserId: '11111111-1111-4111-8111-111111111111',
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
      size: 5,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    },
  )
  return qc
}

describe('AdminProfilePage component', () => {
  beforeEach(() => {
    setSession(null)
  })

  it('renders dedicated hotel owner profile details, read-only email, and managed hotel summary', () => {
    setSession(portalTokens)
    const qc = createTestQueryClient(['CUSTOMER', 'HOTEL_OWNER'])

    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/admin/profile']}>
        <QueryClientProvider client={qc}>
          <AdminProfilePage />
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(markup).toContain('Hồ sơ chủ khách sạn')
    expect(markup).toContain('Nguyễn Thành Đạt')
    expect(markup).toContain('owner@stayhub.vn')
    expect(markup).toContain('+84 901 234 567')
    expect(markup).toContain('Đã xác minh')
    expect(markup).toContain('Đổi ảnh đại diện')
    expect(markup).toContain('id="portal-profile-name"')
    expect(markup).toContain('id="portal-profile-email"')
    expect(markup).toContain('readOnly=""')
    expect(markup).toContain('id="portal-profile-phone"')
    expect(markup).toContain('Thông tin hồ sơ')
    expect(markup).toContain('Bảo mật &amp; Mật khẩu')
    expect(markup).toContain('id="portal-tab-profile" tabindex="0" aria-selected="true"')
    expect(markup).toContain('id="portal-tab-security" tabindex="-1" aria-selected="false"')
    expect(markup).toContain('Cơ sở lưu trú của bạn')
    expect(markup).toContain('thai binh')
    expect(markup).toContain('href="/hotels/22222222-2222-4222-8222-222222222222"')
    qc.clear()
  })

  it('renders admin profile heading for ADMIN role', () => {
    setSession(portalTokens)
    const qc = createTestQueryClient(['ADMIN'], {
      fullName: 'Trần Quản Trị',
      email: 'admin@stayhub.vn',
    })

    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/admin/profile']}>
        <QueryClientProvider client={qc}>
          <AdminProfilePage />
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(markup).toContain('Hồ sơ quản trị')
    expect(markup).toContain('Trần Quản Trị')
    expect(markup).toContain('admin@stayhub.vn')
    expect(markup).toContain('Cơ sở trên hệ thống')
    qc.clear()
  })

  it('renders security password change and session controls when tab=security', () => {
    setSession(portalTokens)
    const qc = createTestQueryClient(['HOTEL_OWNER'])

    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/admin/profile?tab=security']}>
        <QueryClientProvider client={qc}>
          <AdminProfilePage />
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(markup).toContain('Đổi mật khẩu')
    expect(markup).toContain('Mật khẩu hiện tại')
    expect(markup).toContain('Mật khẩu mới')
    expect(markup).toContain('Xác nhận mật khẩu mới')
    expect(markup).toContain('Đăng xuất khỏi phiên này')
    expect(markup).toContain('id="portal-tab-profile" tabindex="-1" aria-selected="false"')
    expect(markup).toContain('id="portal-tab-security" tabindex="0" aria-selected="true"')
    qc.clear()
  })
})
