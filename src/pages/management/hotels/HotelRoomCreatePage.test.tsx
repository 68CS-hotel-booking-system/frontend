import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App as AntApp } from 'antd'
import { HotelRoomCreatePage } from './HotelRoomCreatePage'

vi.mock('@/features/hotels', () => ({
  useHotelWorkspace: () => ({
    hotelId: 'h-1',
    hotel: { id: 'h-1', name: 'Thai Binh Hotel', status: 'ACTIVE' },
  }),
}))

vi.mock('@/features/rooms', async () => {
  const actual = await vi.importActual<typeof import('@/features/rooms')>('@/features/rooms')
  return {
    ...actual,
    useManagementRoomTypesQuery: () => ({
      isPending: false,
      isError: false,
      data: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          hotelId: 'h-1',
          name: 'Phòng Deluxe hướng biển',
          description: '',
          maxAdults: 2,
          maxChildren: 1,
          basePrice: 1200000,
          active: true,
        },
      ],
      refetch: vi.fn(),
    }),
    useManagementRoomMutations: () => ({
      createRoom: { mutateAsync: vi.fn(), isPending: false },
      createRoomType: { mutateAsync: vi.fn(), isPending: false },
      updateRoomType: { mutateAsync: vi.fn(), isPending: false },
    }),
  }
})

function renderCreatePage(url: string) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}>
      <QueryClientProvider client={new QueryClient()}>
        <AntApp>
          <Routes>
            <Route path="hotels/:hotelId/rooms/new" element={<HotelRoomCreatePage />} />
          </Routes>
        </AntApp>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('HotelRoomCreatePage', () => {
  it('renders accessible labels, distinct Segmented aria-labels, and zero inline alert styles on ?tab=room', () => {
    const html = renderCreatePage('/hotels/h-1/rooms/new?tab=room&roomTypeId=11111111-1111-4111-8111-111111111111')

    expect(html).toContain('aria-label="Chọn loại mục cần tạo"')
    expect(html).toContain('aria-label="Thời điểm bắt đầu phục vụ"')
    expect(html).toContain('for="create-room-type-id"')
    expect(html).toContain('for="create-room-number"')
    expect(html).toContain('for="create-room-readiness"')
    expect(html).toContain('for="create-room-floor"')
    expect(html).toContain('for="create-room-operational-until"')
    expect(html).toContain('Tạo phòng thuộc hạng: Phòng Deluxe hướng biển')
    expect(html).not.toContain('background:#eff9f5')
    expect(html).not.toContain('QUẢN LÝ PHÒNG &amp; HẠNG PHÒNG')
  })

  it('renders room-type creation tab with scoped section headings and accessible fields', () => {
    const html = renderCreatePage('/hotels/h-1/rooms/new?tab=room-type')

    expect(html).toContain('class="rooms-section-title mb-4"')
    expect(html).toContain('for="create-room-type-name"')
    expect(html).toContain('for="create-room-type-adults"')
    expect(html).toContain('for="create-room-type-children"')
    expect(html).toContain('for="create-room-type-base-price"')
    expect(html).toContain('for="create-room-type-active"')
    expect(html).toContain('for="create-room-type-description"')
  })
})
