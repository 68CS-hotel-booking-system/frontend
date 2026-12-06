import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { HotelOverviewPage } from './HotelOverviewPage'

const mockState = vi.hoisted(() => ({
  coverImageUrl: null as string | null,
}))

vi.mock('@/features/auth', () => ({
  useCurrentUser: () => ({ isAdmin: false, isOwner: true }),
}))

vi.mock('@/features/bookings', () => ({
  useBookings: () => ({
    isPending: false,
    isError: false,
    data: { totalElements: 8 },
  }),
}))

vi.mock('@/features/finance', () => ({
  HotelContractNotice: () => <div data-testid="contract-notice" />,
  useFinanceDashboard: () => ({ query: { data: undefined }, canView: true, isAdmin: false }),
}))

vi.mock('@/features/hotel-review-requests', () => ({
  HotelReviewResultPanel: () => <div data-testid="review-result" />,
}))

vi.mock('@/features/hotels', () => ({
  useHotelWorkspace: () => ({
    hotelId: 'f2ab1905-61ce-44e1-a91c-dbea588f40e5',
    refetch: vi.fn(),
    completion: {
      percent: 90,
      sections: {
        info: true,
        photos: true,
        amenities: true,
        rooms: true,
        pricing: false,
        policies: true,
        bookings: false,
        reviews: false,
      },
    },
    hotel: {
      id: 'f2ab1905-61ce-44e1-a91c-dbea588f40e5',
      ownerUserId: 'owner-1',
      name: 'Thai Binh Hotel',
      slug: 'thai-binh',
      cityName: 'Việt Nam',
      cityId: 'city-1',
      address: 'Hoàng Mai',
      description: 'Khách sạn trung tâm thuận tiện di chuyển.',
      starRating: 4,
      latitude: null,
      longitude: null,
      status: 'ACTIVE',
      checkInTime: '07:00:00',
      checkOutTime: '05:00:00',
      amenityIds: ['a1', 'a2', 'a3'],
      roomTypes: [{ id: 'r1' }, { id: 'r2' }, { id: 'r3' }],
      imageCount: 8,
      coverImageUrl: mockState.coverImageUrl,
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-01T00:00:00Z',
    },
  }),
  useHotelProfileAccess: () => ({ canEditProfile: true }),
  HotelStatusBadge: ({ status }: { status: string }) => <span>{status}</span>,
  CompletionChecklist: () => <div data-testid="completion-checklist" />,
  HotelSalesControls: () => <div data-testid="sales-controls" />,
}))

describe('HotelOverviewPage', () => {
  it('renders hero identity, 4 real KPIs, quick operational shortcuts and no placeholder metrics', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <QueryClientProvider client={new QueryClient()}>
          <HotelOverviewPage />
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(html).toContain('Thai Binh Hotel')
    expect(html).toContain('Hồ sơ hoàn thiện')
    expect(html).toContain('90%')
    expect(html).toContain('Đơn đặt phòng')
    expect(html).toContain('>8<')
    expect(html).toContain('Hạng phòng')
    expect(html).toContain('>3<')
    expect(html).toContain('Hình ảnh &amp; Tiện ích')
    expect(html).toContain('8 ảnh')
    expect(html).toContain('3 tiện ích')

    expect(html).toContain('Truy cập nhanh vận hành')
    expect(html).toContain('Danh sách đặt phòng')
    expect(html).toContain('Giá &amp; Tồn kho')
    expect(html).toContain('Quản lý phòng')
    expect(html).toContain('Đánh giá khách')

    expect(html).not.toContain('Chưa thể hiển thị thống kê')
    expect(html).not.toContain('Thống kê vận hành chưa khả dụng')
    expect(html).toContain('role="progressbar"')
    expect(html).toContain('aria-valuenow="90"')
    expect(html).toContain('rel="noopener noreferrer"')
  })
})

describe('HotelOverviewPage eager cover image', () => {
  it('renders hero cover image eagerly with high fetchpriority', () => {
    mockState.coverImageUrl = 'https://cdn.example/hotel-cover.jpg'
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <QueryClientProvider client={new QueryClient()}>
          <HotelOverviewPage />
        </QueryClientProvider>
      </MemoryRouter>,
    )
    expect(html).toContain('loading="eager"')
    expect(html).toMatch(/fetchpriority="high"/i)
    mockState.coverImageUrl = null
  })
})
