import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { ApiError } from '@/shared/api/api-error'
import {
  computeLastStayNight,
  type BookingDetail,
  type BookingRoomCalendar,
} from '../api/booking-api'
import {
  getAvailableRoomsForItem,
  mapAssignRoomsError,
  QUICK_ROOM_CHANGE_REASONS,
} from '../model/room-assignment'
import { RoomAssignmentModalContent } from './RoomAssignmentModal'

const BOOKING_ID = '11111111-1111-4111-8111-111111111111'
const OTHER_BOOKING_ID = '99999999-9999-4999-8999-999999999999'
const HOTEL_ID = '33333333-3333-4333-8333-333333333333'
const ITEM_ID = '44444444-4444-4444-8444-444444444444'
const ROOM_TYPE_ID = '55555555-5555-4555-8555-555555555555'

function makeBooking(overrides?: Partial<BookingDetail>): BookingDetail {
  return {
    id: BOOKING_ID,
    bookingCode: 'HB260022',
    customerId: '22222222-2222-4222-8222-222222222222',
    hotelId: HOTEL_ID,
    checkIn: '2026-12-10',
    checkOut: '2026-12-12',
    nights: 2,
    adults: 2,
    children: 0,
    status: 'CONFIRMED',
    currency: 'VND',
    totalAmount: 4200000,
    roomSubtotalAmount: 4200000,
    surchargeAmount: 0,
    discountAmount: 0,
    expiresAt: '2026-12-08T15:58:41Z',
    createdAt: '2026-12-08T15:43:41Z',
    booker: { fullName: 'Trần Mai Chi', email: 'khach2@hotelbooking.id.vn', phone: '+84912345602' },
    guest: { fullName: 'Trần Mai Chi', email: 'khach2@hotelbooking.id.vn', phone: '+84912345602' },
    items: [
      {
        id: ITEM_ID,
        roomTypeId: ROOM_TYPE_ID,
        roomTypeName: 'Saigon Signature Deluxe',
        quantity: 1,
        adults: 2,
        children: 0,
        subtotalAmount: 4200000,
        nightlyPrices: [
          { stayDate: '2026-12-10', unitPrice: 2100000 },
          { stayDate: '2026-12-11', unitPrice: 2100000 },
        ],
      },
    ],
    ...overrides,
  }
}

function makeCalendar({ assignedToCurrentBooking = false }: { assignedToCurrentBooking?: boolean } = {}): BookingRoomCalendar {
  return {
    hotelId: HOTEL_ID,
    startDate: '2026-12-10',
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
            readiness: 'READY',
            operationalFrom: null,
            operationalUntil: null,
            activeBlocks: [],
            activeAssignments: assignedToCurrentBooking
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
          {
            roomId: 'aaaa0103-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
            roomNumber: '103',
            floor: '1',
            readiness: 'DIRTY',
            operationalFrom: null,
            operationalUntil: null,
            activeBlocks: [],
            activeAssignments: [],
          },
          {
            roomId: 'aaaa0104-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
            roomNumber: '104',
            floor: '1',
            readiness: 'READY',
            operationalFrom: null,
            operationalUntil: null,
            activeBlocks: [{ blockId: 'blk-1', startDate: '2026-12-10', endDate: '2026-12-11', reason: 'Bảo trì' }],
            activeAssignments: [],
          },
          {
            roomId: 'aaaa0105-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
            roomNumber: '105',
            floor: '1',
            readiness: 'READY',
            operationalFrom: null,
            operationalUntil: null,
            activeBlocks: [],
            activeAssignments: [{ assignmentId: 'assign-other', bookingId: OTHER_BOOKING_ID, status: 'ASSIGNED' }],
          },
          {
            roomId: 'aaaa0106-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
            roomNumber: '106',
            floor: '1',
            readiness: 'READY',
            operationalFrom: '2026-12-11',
            operationalUntil: null,
            activeBlocks: [],
            activeAssignments: [],
          },
        ],
      },
    ],
  }
}

describe('RoomAssignmentModal helpers', () => {
  it('computes last stay night safely for single and multi-night stays', () => {
    expect(computeLastStayNight('2026-12-10', '2026-12-12')).toBe('2026-12-11')
    expect(computeLastStayNight('2026-12-10', '2026-12-10')).toBe('2026-12-10')
  })

  it('excludes blocked, occupied, and out-of-window rooms while preserving current assignment', () => {
    const booking = makeBooking()
    const { availableRooms, assignedRooms } = getAvailableRoomsForItem(
      booking,
      ROOM_TYPE_ID,
      makeCalendar({ assignedToCurrentBooking: true }),
    )
    expect(assignedRooms.map((r) => r.roomNumber)).toEqual(['101'])
    expect(availableRooms.map((r) => r.roomNumber)).toEqual(['101', '102', '103'])
  })

  it('maps network, 409 conflict, and BK-15 errors to Vietnamese modal guidance', () => {
    expect(mapAssignRoomsError(new ApiError('offline', { kind: 'network' }))).toBe('Không kết nối được. Thử lại.')
    expect(mapAssignRoomsError(new ApiError('Room busy', { kind: 'http', status: 409 }))).toBe(
      'Phòng này không còn khả dụng. Vui lòng chọn phòng khác.',
    )
    expect(mapAssignRoomsError(new ApiError('Booking is not CONFIRMED', { kind: 'http', status: 400, code: 'BK-15' }))).toBe(
      'Đơn không còn ở trạng thái cho phép đổi phòng. Vui lòng tải lại.',
    )
  })
})

describe('RoomAssignmentModalContent', () => {
  it('renders Mode 1 (first assignment) without reason field or current-room column', () => {
    const html = renderToStaticMarkup(
      <RoomAssignmentModalContent
        booking={makeBooking()}
        calendar={makeCalendar({ assignedToCurrentBooking: false })}
        isSaving={false}
        serverError={null}
        todayIso="2026-12-10"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    )

    expect(html).toContain('role="dialog"')
    expect(html).toContain('aria-modal="true"')
    expect(html).toContain('Phân công phòng')
    expect(html).toContain('Lưu phân công')
    expect(html).toContain('Chọn phòng vật lý')
    expect(html).toContain('101 · Sẵn sàng')
    expect(html).toContain('103 · Chưa dọn')
    expect(html).not.toContain('104 ·')
    expect(html).not.toContain('105 ·')
    expect(html).not.toContain('106 ·')
    expect(html).not.toContain('Phòng hiện tại')
    expect(html).not.toContain('Lý do đổi phòng')
    expect(html).not.toContain('Chưa đến ngày nhận phòng')
  })

  it('renders Mode 2 (swap assigned room) with quick reason chips, BK-16 helper, and early-date callout', () => {
    const html = renderToStaticMarkup(
      <RoomAssignmentModalContent
        booking={makeBooking()}
        calendar={makeCalendar({ assignedToCurrentBooking: true })}
        isSaving={false}
        serverError={null}
        todayIso="2026-12-09"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    )

    expect(html).toContain('Đổi phòng vật lý')
    expect(html).toContain('HB260022')
    expect(html).toContain('Trần Mai Chi · 10/12 → 12/12/2026 (2 đêm)')
    expect(html).toContain('Đã xác nhận')
    expect(html).toContain('Đã thu VNPay')
    expect(html).toContain('Phòng hiện tại')
    expect(html).toContain('Đang gán')
    expect(html).toContain('Phòng mới')
    expect(html).toContain('Chưa đến ngày nhận phòng (10/12/2026). Bạn vẫn có thể phân phòng trước.')
    for (const chip of QUICK_ROOM_CHANGE_REASONS) {
      expect(html).toContain(chip)
    }
    expect(html).toContain('Bắt buộc khi đổi phòng đã phân. Lý do được lưu vào lịch sử kiểm toán (BK-16).')
    expect(html).toContain('Lưu đổi phòng')
    expect(html).toContain('aria-label="Đóng"')
  })

  it('renders in-modal server error and saving spinner while keeping Cancel button enabled', () => {
    const html = renderToStaticMarkup(
      <RoomAssignmentModalContent
        booking={makeBooking()}
        calendar={makeCalendar({ assignedToCurrentBooking: true })}
        isSaving
        serverError="Phòng này không còn khả dụng. Vui lòng chọn phòng khác."
        todayIso="2026-12-10"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    )

    expect(html).toContain('role="alert"')
    expect(html).toContain('Phòng này không còn khả dụng. Vui lòng chọn phòng khác.')
    expect(html).toContain('ram-spinner')
    expect(html).toMatch(/<button type="button" class="ram-btn ram-btn--secondary">Hủy<\/button>/)
  })
})
