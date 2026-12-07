import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { App } from 'antd'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { BookingDetail } from '../api/booking-api'
import { StayOperations } from './StayOperations'

vi.mock('@/features/rooms', () => ({
  useManagementRoomsQuery: () => ({
    isFetching: false,
    isError: false,
    data: { items: [], totalItems: 0 },
    refetch: vi.fn(),
  }),
}))

function makeBooking(status: string): BookingDetail {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    bookingCode: 'BK-20261201-TEST01',
    customerId: '22222222-2222-4222-8222-222222222222',
    hotelId: '33333333-3333-4333-8333-333333333333',
    checkIn: '2026-12-11',
    checkOut: '2026-12-12',
    nights: 1,
    adults: 1,
    children: 0,
    status,
    currency: 'VND',
    totalAmount: 300000,
    roomSubtotalAmount: 300000,
    surchargeAmount: 0,
    discountAmount: 0,
    expiresAt: '2026-12-01T15:58:41Z',
    createdAt: '2026-12-01T15:43:41Z',
    booker: { fullName: 'NGUYEN THANH DAT', email: 'guest@test.local', phone: '+84123456789' },
    guest: { fullName: 'NGUYEN THANH DAT', email: 'guest@test.local', phone: '+84123456789' },
    items: [
      {
        id: '44444444-4444-4444-8444-444444444444',
        roomTypeId: '55555555-5555-4555-8555-555555555555',
        roomTypeName: 'Phòng Deluxe hướng biển',
        quantity: 1,
        adults: 1,
        children: 0,
        subtotalAmount: 300000,
        nightlyPrices: [{ stayDate: '2026-12-11', unitPrice: 300000 }],
      },
    ],
  }
}

function renderOperations(status: string) {
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <App>
        <StayOperations booking={makeBooking(status)} hotelId="33333333-3333-4333-8333-333333333333" />
      </App>
    </QueryClientProvider>,
  )
}

describe('StayOperations', () => {
  it.each(['CANCELLED', 'EXPIRED', 'PENDING_PAYMENT', 'CHECKED_OUT', 'NO_SHOW'])(
    'hides stay operations and room assignment controls completely when status is %s',
    (status) => {
      const html = renderOperations(status)
      expect(html).not.toContain('Vận hành lưu trú')
      expect(html).not.toContain('Phân công / đổi phòng vật lý')
      expect(html).not.toContain('<button')
      expect(html).not.toContain('<input')
      expect(html).not.toContain('<textarea')
    },
  )

  it('shows only check-in, no-show, late-arrival and room assignment when status is CONFIRMED', () => {
    const html = renderOperations('CONFIRMED')
    expect(html).toContain('Nhận phòng')
    expect(html).toContain('Khách không đến')
    expect(html).toContain('Ghi nhận đến muộn')
    expect(html).toContain('Lưu phân công phòng')
    expect(html).not.toContain('Trả phòng')
  })

  it('shows only check-out and hides room assignment when status is CHECKED_IN (BK-15)', () => {
    const html = renderOperations('CHECKED_IN')
    expect(html).toContain('Trả phòng')
    expect(html).not.toContain('Lưu phân công phòng')
    expect(html).not.toContain('Nhận phòng')
    expect(html).not.toContain('Khách không đến')
    expect(html).not.toContain('Ghi nhận đến muộn')
  })
})
