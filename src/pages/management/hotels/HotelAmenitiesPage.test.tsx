import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { App as AntApp } from 'antd'
import { hotelManagementKeys } from '@/features/hotels/hooks/hotel-query-keys'
import { HotelAmenitiesPage } from './HotelAmenitiesPage'

const hotelId = 'f2ab1905-61ce-44e1-a91c-dbea588f40e5'

vi.mock('@/features/auth', () => ({
  useCurrentUser: () => ({
    isAdmin: false,
    isOwner: true,
    currentUser: { id: 'owner-1' },
  }),
}))

vi.mock('@/features/hotel-review-requests', () => ({
  useHotelReviewRequests: () => ({
    isSuccess: true,
    isError: false,
    data: {
      content: [{ id: 'req-1', status: 'APPROVED' }],
    },
  }),
}))

vi.mock('@/features/rooms', () => ({
  useManagementRoomTypesQuery: () => ({
    isPending: false,
    isSuccess: true,
    isError: false,
    data: [
      { id: '605738fb-1111-4111-8111-111111111111', name: 'Phòng Deluxe hướng biển', maxAdults: 2, maxChildren: 0, active: true },
      { id: '731300e5-2222-4222-8222-222222222222', name: 'Phòng Deluxe hướng biển', maxAdults: 2, maxChildren: 1, active: true },
      { id: '33333333-3333-4333-8333-333333333333', name: 'phòng vua chúa', maxAdults: 4, maxChildren: 0, active: true },
    ],
  }),
}))

vi.mock('@/features/hotels', async () => {
  const actual = await vi.importActual<typeof import('@/features/hotels')>('@/features/hotels')
  return {
    ...actual,
    useHotelWorkspace: () => ({
      hotelId,
      hotel: {
        id: hotelId,
        ownerUserId: 'owner-1',
        name: 'thai binh',
        status: 'ACTIVE',
      },
    }),
    useAmenityCounts: () => [
      { data: [], isError: false, refetch: vi.fn() },
      { data: [], isError: false, refetch: vi.fn() },
      { data: [], isError: false, refetch: vi.fn() },
    ],
  }
})

describe('HotelAmenitiesPage', () => {
  it('renders clean workspace without duplicate breadcrumbs, raw UUID suffixes, duplicate scope tag, or double-plus CTA', () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    client.setQueryData(hotelManagementKeys.amenities('api:HOTEL'), [
      { id: 'a-1', code: 'POOL', name: 'Hồ bơi', category: 'HOTEL' },
      { id: 'a-2', code: 'GYM', name: 'Phòng gym', category: 'HOTEL' },
    ])
    client.setQueryData(hotelManagementKeys.scopedAmenities(hotelId, undefined), {
      hotelId,
      roomId: null,
      catalogAmenities: [{ id: 'a-1', code: 'POOL', name: 'Hồ bơi', category: 'HOTEL' }],
      customAmenities: [],
      inheritedAmenities: [],
    })

    const router = createMemoryRouter(
      [{ path: '/hotels/:hotelId/amenities', element: <HotelAmenitiesPage /> }],
      { initialEntries: [`/hotels/${hotelId}/amenities`] },
    )

    const html = renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <AntApp>
          <RouterProvider router={router} />
        </AntApp>
      </QueryClientProvider>,
    )
    client.clear()

    expect(html).toContain('TIỆN NGHI &amp; DỊCH VỤ')
    expect(html).toContain('Tiện ích')
    expect(html).toContain('Hạng #1 · 2 người lớn')
    expect(html).toContain('Hạng #2 · 2 người lớn, 1 trẻ em')
    expect(html).toContain('Thêm tiện ích riêng')

    expect(html).not.toContain('href="/hotels"')
    expect(html).not.toContain('Mã: …')
    expect(html).not.toContain('…605738fb')
    expect(html).not.toContain('+ Thêm')
  })
})
