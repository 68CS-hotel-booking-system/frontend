import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App as AntApp } from 'antd'
import { HotelRoomsPage } from './HotelRoomsPage'

const mockState = vi.hoisted(() => ({
  roomTypes: [
    {
      id: '11111111-1111-4111-8111-111111111111',
      hotelId: 'h-1',
      name: 'Phòng Deluxe hướng biển',
      description: 'Tầng cao nhìn ra vịnh',
      maxAdults: 2,
      maxChildren: 1,
      basePrice: 1200000,
      active: true,
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      hotelId: 'h-1',
      name: 'Phòng Standard',
      description: '',
      maxAdults: 2,
      maxChildren: 0,
      basePrice: 0,
      active: true,
    },
  ],
  rooms: [
    {
      id: 'r-101',
      hotelId: 'h-1',
      roomTypeId: '11111111-1111-4111-8111-111111111111',
      roomNumber: '101',
      floor: '1',
      readiness: 'ready' as const,
      operationalStatus: 'OPERATING' as const,
      operationalFrom: '2026-12-01T00:00:00Z',
      operationalUntil: null,
    },
  ],
}))

vi.mock('@/features/auth', () => ({
  useCurrentUser: () => ({ isAdmin: false, isOwner: true }),
}))

vi.mock('@/features/hotel-review-requests', () => ({
  useHotelReviewRequests: () => ({
    isSuccess: true,
    isError: false,
    data: { content: [{ status: 'APPROVED' }] },
  }),
}))

vi.mock('@/features/hotels', () => ({
  useHotelWorkspace: () => ({
    hotelId: 'h-1',
    hotel: { id: 'h-1', name: 'Thai Binh Hotel', status: 'ACTIVE' },
  }),
  HotelAmenitiesManager: () => <div data-testid="amenities-manager" />,
}))

vi.mock('@/features/rooms', async () => {
  const actual = await vi.importActual<typeof import('@/features/rooms')>('@/features/rooms')
  return {
    ...actual,
    useManagementRoomTypesQuery: () => ({
      isPending: false,
      isError: false,
      data: mockState.roomTypes,
      refetch: vi.fn(),
    }),
    useManagementRoomsQuery: () => ({
      isPending: false,
      isError: false,
      data: { items: mockState.rooms, totalItems: mockState.rooms.length },
      refetch: vi.fn(),
    }),
    useManagementRoomMutations: () => ({
      updateRoom: { mutateAsync: vi.fn(), isPending: false },
    }),
  }
})

function renderRoomsPage(url = '/hotels/h-1/rooms') {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}>
      <QueryClientProvider client={new QueryClient()}>
        <AntApp>
          <Routes>
            <Route path="hotels/:hotelId/rooms" element={<HotelRoomsPage />} />
          </Routes>
        </AntApp>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('HotelRoomsPage', () => {
  it('renders accessible tablist, labeled filter, mobile cards and desktop table for physical rooms', () => {
    const html = renderRoomsPage('/hotels/h-1/rooms')

    expect(html).toContain('role="tablist"')
    expect(html).toContain('id="tab-rooms"')
    expect(html).toContain('class="rooms-tab-btn is-active"')
    expect(html).toContain('aria-selected="true"')
    expect(html).toContain('for="rooms-filter-type"')
    expect(html).toContain('id="rooms-filter-type"')
    expect(html).toContain('Phòng 101')
    expect(html).toContain('md:hidden')
    expect(html).toContain('hidden md:block')
    expect(html).not.toContain('QUẢN LÝ PHÒNG &amp; LƯU TRÚ')
  })

  it('syncs active tab with ?tab=types and shows warning tag for unset basePrice', () => {
    const html = renderRoomsPage('/hotels/h-1/rooms?tab=types')

    expect(html).toContain('id="panel-types"')
    expect(html).toMatch(/id="tab-types"[^>]*class="rooms-tab-btn is-active"/)
    expect(html).toContain('Phòng Deluxe hướng biển')
    expect(html).toContain('Phòng Standard')
    expect(html).toContain('Chưa thiết lập')
    expect(html).toContain('ant-tag-warning')
  })
})
