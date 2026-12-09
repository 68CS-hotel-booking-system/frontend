import { ApiError, errorMessage } from '@/shared/api/api-error'
import {
  computeLastStayNight,
  type BookingDetail,
  type BookingRoomCalendar,
  type CalendarPhysicalRoom,
} from '../api/booking-api'

export const QUICK_ROOM_CHANGE_REASONS = [
  'Phòng chưa dọn kịp',
  'Thiết bị hỏng',
  'Khách yêu cầu đổi',
] as const

export interface ItemSelectionPlan {
  item: BookingDetail['items'][number]
  availableRooms: CalendarPhysicalRoom[]
  assignedRooms: CalendarPhysicalRoom[]
  initialSelectedIds: string[]
}

export function mapAssignRoomsError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.kind === 'network' || error.kind === 'timeout') {
      return 'Không kết nối được. Thử lại.'
    }
    if (error.code === 'BK-15' || (error.message.includes('CONFIRMED') && !error.message.includes('BK-16'))) {
      return 'Đơn không còn ở trạng thái cho phép đổi phòng. Vui lòng tải lại.'
    }
    if (
      error.status === 409
      || /available|occupied|block|trùng|khả dụng|đã được phân/i.test(error.message)
    ) {
      return 'Phòng này không còn khả dụng. Vui lòng chọn phòng khác.'
    }
    return error.message
  }
  return errorMessage(error)
}

export function getAvailableRoomsForItem(
  booking: BookingDetail,
  roomTypeId: string,
  calendar?: BookingRoomCalendar,
): { availableRooms: CalendarPhysicalRoom[]; assignedRooms: CalendarPhysicalRoom[] } {
  const entry = calendar?.roomTypes.find((rt) => rt.roomTypeId === roomTypeId)
  if (!entry) return { availableRooms: [], assignedRooms: [] }

  const lastNight = computeLastStayNight(booking.checkIn, booking.checkOut)
  const assignedRooms: CalendarPhysicalRoom[] = []
  const availableRooms: CalendarPhysicalRoom[] = []

  for (const room of entry.rooms) {
    const isAssignedToThisBooking = room.activeAssignments.some((a) => a.bookingId === booking.id)
    if (isAssignedToThisBooking) {
      assignedRooms.push(room)
      availableRooms.push(room)
      continue
    }

    const blocked = room.activeBlocks.length > 0
    const occupiedByOther = room.activeAssignments.some((a) => a.bookingId !== booking.id)
    const outsideOperational = Boolean(
      (room.operationalFrom && room.operationalFrom > booking.checkIn)
      || (room.operationalUntil && room.operationalUntil < lastNight),
    )

    if (!blocked && !occupiedByOther && !outsideOperational) {
      availableRooms.push(room)
    }
  }

  availableRooms.sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, 'vi', { numeric: true }))
  assignedRooms.sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, 'vi', { numeric: true }))
  return { availableRooms, assignedRooms }
}

export function buildItemPlans(booking: BookingDetail, calendar?: BookingRoomCalendar): ItemSelectionPlan[] {
  return booking.items.map((item) => {
    const { availableRooms, assignedRooms } = getAvailableRoomsForItem(booking, item.roomTypeId, calendar)
    const scopedAssigned = assignedRooms.filter((room) =>
      room.activeAssignments.some((a) => a.bookingId === booking.id && (!a.bookingItemId || a.bookingItemId === item.id)),
    )
    const effectiveAssigned = (scopedAssigned.length > 0 ? scopedAssigned : assignedRooms).slice(0, item.quantity)

    const usedIds = new Set<string>()
    const initialSelectedIds: string[] = []

    for (let slot = 0; slot < item.quantity; slot += 1) {
      const currentRoom = effectiveAssigned[slot]
      const readyCandidate = availableRooms.find(
        (r) => r.readiness === 'READY' && r.roomId !== currentRoom?.roomId && !usedIds.has(r.roomId),
      )
      const otherCandidate = availableRooms.find(
        (r) => r.roomId !== currentRoom?.roomId && !usedIds.has(r.roomId),
      )
      const fallbackSame = currentRoom && !usedIds.has(currentRoom.roomId) ? currentRoom : undefined
      const picked = effectiveAssigned.length > 0
        ? (readyCandidate ?? otherCandidate ?? fallbackSame)
        : (readyCandidate ?? availableRooms.find((r) => !usedIds.has(r.roomId)))

      if (picked) {
        usedIds.add(picked.roomId)
        initialSelectedIds.push(picked.roomId)
      } else {
        initialSelectedIds.push('')
      }
    }

    return { item, availableRooms, assignedRooms: effectiveAssigned, initialSelectedIds }
  })
}

export function sameRoomSet(a: string[], b: string[]) {
  if (a.length !== b.length) return false
  const sortedA = [...a].sort()
  const sortedB = [...b].sort()
  return sortedA.every((id, index) => id === sortedB[index])
}
