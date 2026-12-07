import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App as AntApp } from 'antd'
import { EditRoomTypeModal } from './EditRoomTypeModal'

vi.mock('antd', async () => {
  const actual = await vi.importActual<typeof import('antd')>('antd')
  return {
    ...actual,
    Modal: ({
      open,
      title,
      children,
      footer,
      className,
    }: {
      open?: boolean
      title?: ReactNode
      children?: ReactNode
      footer?: ReactNode
      className?: string
    }) =>
      open ? (
        <div role="dialog" aria-modal="true" className={className}>
          <div>{title}</div>
          <div>{children}</div>
          {footer !== null && <div>{footer}</div>}
        </div>
      ) : null,
  }
})

vi.mock('@/features/hotels', () => ({
  HotelAmenitiesManager: () => <div data-testid="hotel-amenities-manager" />,
  RoomTypeAmenitiesSummary: () => <div data-testid="room-type-amenities-summary" />,
}))

vi.mock('../hooks/use-management-room-mutations', () => ({
  useManagementRoomMutations: () => ({
    updateRoomType: { mutateAsync: vi.fn(), isPending: false },
  }),
}))

describe('EditRoomTypeModal', () => {
  it('renders sticky footer, accessible labels, and unchanged hint cleanly', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <QueryClientProvider client={new QueryClient()}>
          <AntApp>
            <EditRoomTypeModal
              open
              hotelId="h-1"
              roomType={{
                id: 'rt-1',
                hotelId: 'h-1',
                name: 'Phòng Deluxe',
                description: 'Rộng rãi',
                maxAdults: 2,
                maxChildren: 1,
                basePrice: 500000,
                active: true,
              }}
              onClose={vi.fn()}
            />
          </AntApp>
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(html).toContain('hotel-rooms-modal')
    expect(html).toContain('hotel-rooms-modal-scroll')
    expect(html).toContain('hotel-rooms-modal-footer')
    expect(html).toContain('for="edit-room-type-name"')
    expect(html).toContain('for="edit-room-type-adults"')
    expect(html).toContain('for="edit-room-type-children"')
    expect(html).toContain('for="edit-room-type-base-price"')
    expect(html).toContain('for="edit-room-type-active"')
    expect(html).toContain('for="edit-room-type-description"')
    expect(html).toContain('Chưa có thay đổi mới')
    expect(html).toContain('Lưu thay đổi')
    expect(html).toContain('Hủy')
    expect(html).not.toContain('ant-input-number-group-addon')
  })
})
