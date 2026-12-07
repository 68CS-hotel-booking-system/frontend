import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RoomTypeDetailsModal } from './RoomTypeDetailsModal'

vi.mock('antd', async () => {
  const actual = await vi.importActual<typeof import('antd')>('antd')
  return {
    ...actual,
    Modal: ({
      open,
      title,
      children,
      className,
    }: {
      open?: boolean
      title?: ReactNode
      children?: ReactNode
      className?: string
    }) =>
      open ? (
        <div role="dialog" aria-modal="true" className={className}>
          <div>{title}</div>
          <div>{children}</div>
        </div>
      ) : null,
  }
})

vi.mock('@/features/hotels', () => ({
  RoomTypeAmenitiesSummary: () => <div data-testid="room-type-amenities-summary" />,
}))

vi.mock('../hooks/use-room-type-images', () => ({
  useRoomTypeImages: () => ({ isPending: false, isError: false, data: [] }),
  useUploadRoomTypeImage: () => ({ isPending: false, isError: false, isSuccess: false, reset: vi.fn(), mutate: vi.fn() }),
}))

describe('RoomTypeDetailsModal', () => {
  it('renders sticky footer, heading classes, warning tag for unset price, and accessible file input', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <QueryClientProvider client={new QueryClient()}>
          <RoomTypeDetailsModal
            hotelId="h-1"
            roomType={{
              id: 'rt-1',
              hotelId: 'h-1',
              name: 'Phòng Deluxe hướng biển',
              description: '',
              maxAdults: 2,
              maxChildren: 0,
              basePrice: 0,
              active: true,
            }}
            onClose={vi.fn()}
            onEdit={vi.fn()}
            onAmenities={vi.fn()}
            onViewRooms={vi.fn()}
          />
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(html).toContain('hotel-rooms-modal')
    expect(html).toContain('hotel-rooms-modal-scroll')
    expect(html).toContain('hotel-rooms-modal-footer')
    expect(html).toContain('class="rooms-modal-heading"')
    expect(html).toContain('class="rooms-modal-subheading"')
    expect(html).toContain('aria-label="Chọn ảnh hạng phòng để tải lên"')
    expect(html).toContain('Chưa thiết lập')
    expect(html).toContain('Chỉnh sửa hạng phòng')
    expect(html).toContain('Xem phòng vật lý thuộc hạng')
  })
})
