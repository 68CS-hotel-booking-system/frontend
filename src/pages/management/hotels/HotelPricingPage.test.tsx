import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { App as AntApp } from 'antd'
import dayjs from 'dayjs'
import { HotelPricingPage } from './HotelPricingPage'

const hotelId = 'f2ab1905-61ce-44e1-a91c-dbea588f40e5'

vi.mock('@/features/hotels', async () => {
  const actual = await vi.importActual<typeof import('@/features/hotels')>('@/features/hotels')
  return {
    ...actual,
    useHotelWorkspace: () => ({
      hotelId,
      hotel: {
        id: hotelId,
        name: 'thai binh',
        status: 'ACTIVE',
      },
    }),
  }
})

const mockInventory = vi.hoisted(() => ({
  calendar: {
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    refetch: vi.fn(),
    data: {
      roomTypes: [
        {
          roomTypeId: '605738fb-1111-4111-8111-111111111111',
          roomTypeName: 'Phòng Deluxe hướng biển',
          dailySummaries: [
            {
              date: '2026-11-28',
              operationalRooms: 1,
              blockedRooms: 0,
              reservedRooms: 0,
              availableRooms: 1,
            },
          ],
          rooms: [
            { roomId: 'r-101', roomNumber: '101', floor: '2', readiness: 'READY' },
          ],
        },
        {
          roomTypeId: '731300e5-2222-4222-8222-222222222222',
          roomTypeName: 'Phòng Deluxe hướng biển',
          dailySummaries: [],
          rooms: [],
        },
      ],
    },
  },
  blocks: {
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
    data: [],
  },
  mutation: {
    isPending: false,
    isError: false,
    mutateAsync: vi.fn(),
  },
}))

vi.mock('@/features/rooms/hooks/use-inventory', () => ({
  useInventory: () => mockInventory,
}))

vi.mock('@/features/rooms', async () => {
  const actual = await vi.importActual<typeof import('@/features/rooms')>('@/features/rooms')
  return {
    ...actual,
    useManagementRoomTypesQuery: () => ({
      isPending: false,
      isError: false,
      data: [
        { id: '605738fb-1111-4111-8111-111111111111', name: 'Phòng Deluxe hướng biển', maxAdults: 2, maxChildren: 1, basePrice: 300000, active: true },
        { id: '731300e5-2222-4222-8222-222222222222', name: 'Phòng Deluxe hướng biển', maxAdults: 2, maxChildren: 1, basePrice: 350000, active: true },
      ],
    }),
  }
})

function renderPricingPage(initialPath: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter(
    [{ path: '/hotels/:hotelId/pricing', element: <HotelPricingPage /> }],
    { initialEntries: [initialPath] },
  )
  const html = renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <AntApp>
        <RouterProvider router={router} />
      </AntApp>
    </QueryClientProvider>,
  )
  client.clear()
  return html
}

describe('HotelPricingPage', () => {
  it('renders rates tab cleanly without duplicate breadcrumb or raw UUID suffixes', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const html = renderPricingPage(`/hotels/${hotelId}/pricing`)

    expect(html).toContain('DOANH THU &amp; PHÂN PHỐI')
    expect(html).toContain('Giá &amp; Tồn kho')
    expect(html).toContain('Lịch giá theo ngày')
    expect(html).toContain('Tồn kho &amp; Lịch phòng')
    expect(html).toContain('Hạng #1 (2 người lớn, 1 trẻ em)')
    expect(html).not.toContain('href="/hotels"')
    expect(html).not.toContain('…38fb')
    expect(consoleError).not.toHaveBeenCalled()
    consoleError.mockRestore()
  })

  it('renders inventory tab with DD/MM/YYYY dates and disambiguated room type names', () => {
    const html = renderPricingPage(`/hotels/${hotelId}/pricing?tab=inventory`)

    expect(html).toContain('Tồn kho &amp; Lịch phòng')
    expect(html).toContain('Phòng Deluxe hướng biển (Hạng #1)')
    expect(html).toContain(dayjs('2026-11-28').format('DD/MM/YYYY'))
    expect(html).not.toContain('VẬN HÀNH BUỒNG PHÒNG')
    expect(html).not.toContain('>2026-11-28<')
  })
})
