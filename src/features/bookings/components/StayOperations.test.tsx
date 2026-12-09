import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { App } from 'antd'
import { QueryClient, QueryClientProvider, useMutation, useQueryClient } from '@tanstack/react-query'
import type { BookingDetail, BookingRoomCalendar } from '../api/booking-api'
import { bookingKeys } from '../hooks/use-bookings'
import { StayOperations } from './StayOperations'

const BOOKING_ID = '11111111-1111-4111-8111-111111111111'
const HOTEL_ID = '33333333-3333-4333-8333-333333333333'
const ITEM_ID = '44444444-4444-4444-8444-444444444444'
const ROOM_TYPE_ID = '55555555-5555-4555-8555-555555555555'

let mockedCalendar: BookingRoomCalendar | undefined

vi.mock('../hooks/use-bookings', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../hooks/use-bookings')>()
  return {
    ...actual,
    useBookingRoomCalendar: () => ({
      data: mockedCalendar,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
    }),
    useBookingAction: actual.useBookingAction ?? (<T, Result>(action: (payload: T) => Promise<Result>) => {
      const client = useQueryClient()
      return useMutation({
        mutationFn: (payload: T) => action(payload),
        retry: false,
        onSuccess: async () => {
          await client.invalidateQueries({ queryKey: bookingKeys.all })
        },
      })
    }),
  }
})

function makeBooking(status: string, overrides?: Partial<BookingDetail>): BookingDetail {
  return {
    id: BOOKING_ID,
    bookingCode: 'HB260022',
    customerId: '22222222-2222-4222-8222-222222222222',
    hotelId: HOTEL_ID,
    checkIn: '2026-12-11',
    checkOut: '2026-12-12',
    nights: 1,
    adults: 2,
    children: 0,
    status,
    currency: 'VND',
    totalAmount: 4200000,
    roomSubtotalAmount: 4200000,
    surchargeAmount: 0,
    discountAmount: 0,
    expiresAt: '2026-12-01T15:58:41Z',
    createdAt: '2026-12-01T15:43:41Z',
    booker: { fullName: 'Trần Mai Chi', email: 'guest@test.local', phone: '+84123456789' },
    guest: { fullName: 'Trần Mai Chi', email: 'guest@test.local', phone: '+84123456789' },
    items: [
      {
        id: ITEM_ID,
        roomTypeId: ROOM_TYPE_ID,
        roomTypeName: 'Saigon Signature Deluxe',
        quantity: 1,
        adults: 2,
        children: 0,
        subtotalAmount: 4200000,
        nightlyPrices: [{ stayDate: '2026-12-11', unitPrice: 4200000 }],
      },
    ],
    ...overrides,
  }
}

function makeCalendar(assigned: boolean, readiness: 'READY' | 'DIRTY' = 'READY'): BookingRoomCalendar {
  return {
    hotelId: HOTEL_ID,
    startDate: '2026-12-11',
    endDate: '2026-12-11',
    roomTypes: [
      {
        roomTypeId: ROOM_TYPE_ID,
        roomTypeName: 'Saigon Signature Deluxe',
        rooms: [
          {
            roomId: 'aaaa0101-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
            roomNumber: '101',
            floor: '1',
            readiness,
            operationalFrom: null,
            operationalUntil: null,
            activeBlocks: [],
            activeAssignments: assigned
              ? [{ assignmentId: 'assign-1', bookingId: BOOKING_ID, bookingItemId: ITEM_ID, status: 'ASSIGNED' }]
              : [],
          },
          {
            roomId: 'aaaa0102-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
            roomNumber: '102',
            floor: '1',
            readiness: 'READY',
            operationalFrom: null,
            operationalUntil: null,
            activeBlocks: [],
            activeAssignments: [],
          },
        ],
      },
    ],
  }
}

function renderOperations(booking: BookingDetail) {
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <App>
        <StayOperations booking={booking} hotelId={HOTEL_ID} />
      </App>
    </QueryClientProvider>,
  )
}

describe('StayOperations', () => {
  beforeEach(() => {
    mockedCalendar = makeCalendar(false)
  })

  it.each(['CANCELLED', 'EXPIRED', 'PENDING_PAYMENT', 'CHECKED_OUT', 'NO_SHOW'])(
    'hides stay operations and room assignment controls completely when status is %s',
    (status) => {
      const html = renderOperations(makeBooking(status))
      expect(html).not.toContain('Vận hành lưu trú')
      expect(html).not.toContain('<button')
      expect(html).not.toContain('<input')
      expect(html).not.toContain('<textarea')
    },
  )

  it('shows unassigned room summary, modal trigger, and check-in/late-arrival/no-show controls for CONFIRMED', () => {
    const html = renderOperations(makeBooking('CONFIRMED'))
    expect(html).toContain('Chưa phân phòng vật lý')
    expect(html).toContain('Phân công phòng')
    expect(html).toContain('Nhận phòng')
    expect(html).toContain('Khách không đến')
    expect(html).toContain('Ghi nhận đến muộn')
    expect(html).not.toContain('Trả phòng')
    expect(html).not.toContain('id="room-change-reason"')
  })

  it('shows assigned room badge and Đổi phòng button when room is already assigned, with future-date notice', () => {
    mockedCalendar = makeCalendar(true, 'READY')
    const html = renderOperations(
      makeBooking('CONFIRMED', { checkIn: '2099-12-11', checkOut: '2099-12-12' }),
    )
    expect(html).toContain('Phòng 101')
    expect(html).toContain('Sẵn sàng')
    expect(html).toContain('Đổi phòng')
    expect(html).toContain('Chưa đến ngày nhận phòng (11/12/2099). Bạn vẫn có thể phân phòng trước.')
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*><span>Nhận phòng<\/span><\/button>/)
  })

  it('shows dirty-room action and disables check-in when assigned room is DIRTY', () => {
    mockedCalendar = makeCalendar(true, 'DIRTY')
    const html = renderOperations(makeBooking('CONFIRMED'))
    expect(html).toContain('Chưa dọn')
    expect(html).toContain('Đánh dấu 101 Sẵn sàng')
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*><span>Nhận phòng<\/span><\/button>/)
  })

  it('shows only check-out and read-only room number when status is CHECKED_IN (BK-15)', () => {
    mockedCalendar = makeCalendar(true, 'READY')
    const html = renderOperations(makeBooking('CHECKED_IN'))
    expect(html).toContain('Phòng đang ở: 101')
    expect(html).toContain('Trả phòng')
    expect(html).not.toContain('Phân công phòng')
    expect(html).not.toContain('Đổi phòng')
    expect(html).not.toContain('Nhận phòng')
    expect(html).not.toContain('Khách không đến')
    expect(html).not.toContain('Ghi nhận đến muộn')
  })
})
