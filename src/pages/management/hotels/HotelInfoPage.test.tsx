import { describe, expect, it, vi, beforeEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { App as AntApp } from 'antd'
import { HotelInfoPage } from './HotelInfoPage'

const mockState = vi.hoisted(() => ({
  canEditProfile: true,
  readOnlyReason: 'Hồ sơ đang chờ xét duyệt.',
}))

vi.mock('@/features/hotels', async () => {
  const actual = await vi.importActual<typeof import('@/features/hotels')>('@/features/hotels')
  return {
    ...actual,
    useHotelWorkspace: () => ({
      hotelId: 'f2ab1905-61ce-44e1-a91c-dbea588f40e5',
      hotel: {
        id: 'f2ab1905-61ce-44e1-a91c-dbea588f40e5',
        ownerUserId: '1ce5f67d-bc23-415e-9a7b-7490563c80d2',
        ownerName: null,
        cityId: 'city-1',
        cityName: 'Thái Bình',
        name: 'thai binh',
        starRating: 4,
        address: '123 Lê Lợi',
        contactPhone: '0901234567',
        contactEmail: 'owner@thaibinh.vn',
        latitude: 19.266484,
        longitude: 105.70805,
        checkInTime: '14:00:00',
        checkOutTime: '12:00:00',
        description: 'Khách sạn trung tâm.',
        status: 'ACTIVE',
        isSalesOpen: true,
        isPublished: true,
        version: 3,
      },
    }),
    useHotelProfileAccess: () => ({
      canEditProfile: mockState.canEditProfile,
      readOnlyReason: mockState.readOnlyReason,
    }),
    useCitiesQuery: () => ({
      isPending: false,
      data: [{ id: 'city-1', name: 'Thái Bình' }],
    }),
  }
})

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <AntApp>
          <HotelInfoPage />
        </AntApp>
      </QueryClientProvider>
    </MemoryRouter>,
  )
  client.clear()
  return html
}

describe('HotelInfoPage', () => {
  beforeEach(() => {
    mockState.canEditProfile = true
    mockState.readOnlyReason = 'Hồ sơ đang chờ xét duyệt.'
  })

  it('renders clean editable hotel info without AI-slop cards, raw UUIDs, or duplicate breadcrumbs', () => {
    const html = renderPage()

    expect(html).toContain('Thông tin chung')
    expect(html).toContain('Thông tin định danh &amp; Liên hệ')
    expect(html).toContain('Vị trí &amp; Tọa độ')
    expect(html).toContain('Giờ nhận &amp; trả phòng')
    expect(html).toContain('aria-label="Số điện thoại liên hệ"')
    expect(html).toContain('aria-label="Email liên hệ"')
    expect(html).toMatch(/id="[^"]+-starRating"/)
    expect(html).toContain('width:100%')

    expect(html).not.toContain('Chủ sở hữu cơ sở')
    expect(html).not.toContain('Chủ cơ sở StayHub')
    expect(html).not.toContain('1ce5f67d-bc23-415e-9a7b-7490563c80d2')
    expect(html).not.toContain('Tiến độ hồ sơ cơ bản')
    expect(html).not.toContain('Sao tiêu chuẩn')
    expect(html).not.toContain('href="/hotels"')
  })

  it('renders read-only view cleanly when profile editing is locked', () => {
    mockState.canEditProfile = false
    mockState.readOnlyReason = 'Admin chỉ xem hồ sơ.'

    const html = renderPage()

    expect(html).toContain('aria-label="Thông tin khách sạn chỉ đọc"')
    expect(html).toContain('Hồ sơ chỉ đọc:')
    expect(html).toContain('Admin chỉ xem hồ sơ.')
    expect(html).not.toContain('<input')
    expect(html).not.toContain('<textarea')
  })
})
