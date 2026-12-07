import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { HotelBookingsPage } from './HotelBookingsPage'

vi.mock('@/features/hotels', () => ({
  useHotelWorkspace: () => ({
    hotelId: 'f2ab1905-61ce-44e1-a91c-dbea588f40e5',
    hotel: {
      id: 'f2ab1905-61ce-44e1-a91c-dbea588f40e5',
      name: 'Thai Binh Hotel',
    },
  }),
}))

vi.mock('@/features/bookings', () => ({
  BookingList: ({ hotelId }: { hotelId?: string }) => <div data-testid="booking-list">{hotelId}</div>,
}))

describe('HotelBookingsPage', () => {
  it('renders clean UTF-8 Vietnamese title and description without mojibake', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <HotelBookingsPage />
      </MemoryRouter>,
    )

    expect(html).toContain('Danh sách đặt phòng')
    expect(html).toContain('Theo dõi và xử lý đơn đặt phòng tại Thai Binh Hotel.')
    expect(html).not.toContain('├')
    expect(html).not.toContain('─æ')
    expect(html).not.toContain('ß║')
  })
})
