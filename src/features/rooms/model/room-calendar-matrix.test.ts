import { describe, expect, it } from 'vitest'
import {
  buildRoomTimelineSegments,
  disambiguateRoomTypes,
  enumerateIsoDates,
  formatDayMonth,
  formatFullViDate,
  formatViWeekday,
  resolveCalendarDates,
  type CalendarRoomEntry,
  type CalendarRoomTypeEntry,
} from './room-calendar-matrix'

const HOTEL_ID = '11111111-1111-4111-8111-111111111111'
const ROOM_TYPE_ID = '22222222-2222-4222-8222-222222222222'
const ROOM_ID = '33333333-3333-4333-8333-333333333333'

describe('room-calendar-matrix', () => {
  it('enumerates inclusive ISO dates and resolves summary dates before falling back to range', () => {
    expect(enumerateIsoDates('2026-12-09', '2026-12-11')).toEqual([
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
    ])

    const roomTypes: CalendarRoomTypeEntry[] = [
      {
        roomTypeId: ROOM_TYPE_ID,
        roomTypeName: 'Deluxe',
        rooms: [],
        dailySummaries: [
          { date: '2026-11-29', operationalRooms: 2, blockedRooms: 0, reservedRooms: 0, availableRooms: 2 },
          { date: '2026-11-28', operationalRooms: 2, blockedRooms: 0, reservedRooms: 1, availableRooms: 1 },
        ],
      },
    ]

    expect(
      resolveCalendarDates(roomTypes, { startDate: '2026-12-09', endDate: '2026-12-15' }),
    ).toEqual(['2026-11-28', '2026-11-29'])
  })

  it('merges contiguous active blocks and exclusive-checkout assignments cleanly', () => {
    const dates = ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']
    const room: CalendarRoomEntry = {
      roomId: ROOM_ID,
      roomNumber: '101',
      floor: '1',
      readiness: 'READY',
      operationalFrom: '2026-12-09T00:00:00Z',
      operationalUntil: '2026-12-12',
      activeBlocks: [
        {
          id: 'blk-1',
          hotelId: HOTEL_ID,
          roomTypeId: ROOM_TYPE_ID,
          roomId: ROOM_ID,
          startDate: '2026-12-09',
          endDate: '2026-12-09',
          reason: 'Sửa điều hòa',
          status: 'ACTIVE',
          releasedAt: null,
          releaseReason: null,
        },
        {
          id: 'blk-released',
          hotelId: HOTEL_ID,
          roomTypeId: ROOM_TYPE_ID,
          roomId: ROOM_ID,
          startDate: '2026-12-12',
          endDate: '2026-12-12',
          reason: 'Đã mở lại',
          status: 'RELEASED',
          releasedAt: '2026-12-12T01:00:00Z',
          releaseReason: 'Xong',
        },
      ],
      activeAssignments: [
        {
          id: 'assign-1',
          bookingId: '44444444-4444-4444-8444-444444444444',
          roomId: ROOM_ID,
          startDate: '2026-12-10',
          endDate: '2026-12-12',
          status: 'ASSIGNED',
        },
      ],
    }

    const segments = buildRoomTimelineSegments(room, dates)
    expect(segments.map((s) => ({ kind: s.kind, span: s.span }))).toEqual([
      { kind: 'block', span: 1 },
      { kind: 'assignment', span: 2 },
      { kind: 'empty', span: 1 },
      { kind: 'inactive', span: 1 },
    ])
  })

  it('safely handles minimal room entries without blocks/assignments and formats Vietnamese dates', () => {
    const minimalRoom: CalendarRoomEntry = {
      roomId: ROOM_ID,
      roomNumber: '201',
      floor: '2',
      readiness: 'DIRTY',
    }
    const segments = buildRoomTimelineSegments(minimalRoom, ['2026-12-09', '2026-12-10'])
    expect(segments).toEqual([
      { kind: 'empty', date: '2026-12-09', span: 1 },
      { kind: 'empty', date: '2026-12-10', span: 1 },
    ])

    expect(formatViWeekday('2026-12-09')).toBe('T4')
    expect(formatDayMonth('2026-12-09')).toBe('09/12')
    expect(formatFullViDate('2026-12-09')).toBe('09/12/2026')

    const map = disambiguateRoomTypes([
      { roomTypeId: 'rt-1', roomTypeName: 'Deluxe', rooms: [] },
      { roomTypeId: 'rt-2', roomTypeName: 'Deluxe', rooms: [] },
      { roomTypeId: 'rt-3', roomTypeName: 'Suite', rooms: [] },
    ])
    expect(map.get('rt-1')).toBe('Deluxe (Hạng #1)')
    expect(map.get('rt-2')).toBe('Deluxe (Hạng #2)')
    expect(map.get('rt-3')).toBe('Suite')
  })
})
