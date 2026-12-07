import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { BookingList } from './BookingList'

vi.mock('../hooks/use-bookings', () => ({
  useBookings: () => ({
    isPending: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
    data: {
      content: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          bookingCode: 'BK-20261118-05BF51',
          customerId: '22222222-2222-4222-8222-222222222222',
          hotelId: 'f2ab1905-61ce-44e1-a91c-dbea588f40e5',
          bookerName: 'NGUYEN THANH DAT',
          guestName: 'NGUYEN THANH DAT',
          checkIn: '2026-11-18',
          checkOut: '2026-11-20',
          nights: 2,
          adults: 2,
          children: 0,
          status: 'PENDING_PAYMENT',
          currency: 'VND',
          totalAmount: 600000,
          expiresAt: '2026-11-18T17:58:30Z',
          createdAt: '2026-11-18T10:00:00Z',
        },
      ],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    },
  }),
  useBooking: () => ({
    isPending: false,
    isError: false,
    data: undefined,
    refetch: vi.fn(),
  }),
}))

describe('BookingList', () => {
  it('renders total count, status chips, search input, formatted dates and action button', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <QueryClientProvider client={new QueryClient()}>
          <BookingList hotelId="f2ab1905-61ce-44e1-a91c-dbea588f40e5" />
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(html).toContain('Đơn đặt phòng của khách sạn')
    expect(html).toContain('Tổng 1 đơn')
    expect(html).toContain('Tìm theo mã đơn hoặc tên khách...')
    expect(html).toContain('BK-20261118-05BF51')
    expect(html).toContain('18/11/2026 → 20/11/2026')
    expect(html).toContain('Chờ thanh toán')
    expect(html).toContain('Chi tiết')
  })
})
