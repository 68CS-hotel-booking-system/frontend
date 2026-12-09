import type { RoomBlock } from '../api/inventory-api'

export interface RoomAssignmentEntry {
  id: string
  bookingId: string
  roomId: string
  startDate: string
  endDate: string
  status: string
}

export interface CalendarRoomEntry {
  roomId: string
  roomNumber: string
  floor: string | null
  readiness: 'READY' | 'DIRTY'
  operationalFrom?: string | null
  operationalUntil?: string | null
  activeBlocks?: RoomBlock[]
  activeAssignments?: RoomAssignmentEntry[]
}

export interface DailySummaryEntry {
  date: string
  operationalRooms: number
  blockedRooms: number
  reservedRooms: number
  availableRooms: number
}

export interface CalendarRoomTypeEntry {
  roomTypeId: string
  roomTypeName: string
  rooms: CalendarRoomEntry[]
  dailySummaries?: DailySummaryEntry[]
}

export type RoomTimelineSegment =
  | { kind: 'block'; startDate: string; endDate: string; span: number; block: RoomBlock }
  | { kind: 'assignment'; startDate: string; endDate: string; span: number; assignment: RoomAssignmentEntry }
  | { kind: 'inactive'; date: string; span: 1 }
  | { kind: 'empty'; date: string; span: 1 }

const VI_WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const
const MAX_ENUMERATED_DAYS = 91

export function enumerateIsoDates(startDate: string, endDate: string): string[] {
  const startMs = Date.parse(`${startDate}T00:00:00Z`)
  const endMs = Date.parse(`${endDate}T00:00:00Z`)
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) return []

  const dates: string[] = []
  for (let ms = startMs, count = 0; ms <= endMs && count < MAX_ENUMERATED_DAYS; ms += 86_400_000, count += 1) {
    dates.push(new Date(ms).toISOString().slice(0, 10))
  }
  return dates
}

export function resolveCalendarDates(
  roomTypes: readonly CalendarRoomTypeEntry[],
  range: { startDate: string; endDate: string },
): string[] {
  const uniqueDates = new Set<string>()
  for (const roomType of roomTypes) {
    for (const summary of roomType.dailySummaries ?? []) {
      uniqueDates.add(summary.date)
    }
  }
  if (uniqueDates.size > 0) {
    return Array.from(uniqueDates).sort()
  }
  return enumerateIsoDates(range.startDate, range.endDate)
}

export function disambiguateRoomTypes(
  roomTypes: readonly CalendarRoomTypeEntry[],
): Map<string, string> {
  const displayNames = new Map<string, string>()
  for (const type of roomTypes) {
    const duplicates = roomTypes.filter((other) => other.roomTypeName === type.roomTypeName)
    if (duplicates.length > 1) {
      const idx = duplicates.findIndex((other) => other.roomTypeId === type.roomTypeId) + 1
      displayNames.set(type.roomTypeId, `${type.roomTypeName} (Hạng #${idx})`)
    } else {
      displayNames.set(type.roomTypeId, type.roomTypeName)
    }
  }
  return displayNames
}

function assignmentCoversDate(assignment: RoomAssignmentEntry, date: string): boolean {
  if (assignment.startDate === assignment.endDate) {
    return date === assignment.startDate
  }
  return date >= assignment.startDate && date < assignment.endDate
}

export function buildRoomTimelineSegments(
  room: CalendarRoomEntry,
  dates: readonly string[],
): RoomTimelineSegment[] {
  const activeBlocks = (room.activeBlocks ?? []).filter((block) => block.status === 'ACTIVE')
  const activeAssignments = room.activeAssignments ?? []
  const opFrom = room.operationalFrom ? room.operationalFrom.slice(0, 10) : null
  const opUntil = room.operationalUntil ? room.operationalUntil.slice(0, 10) : null

  const segments: RoomTimelineSegment[] = []

  for (const date of dates) {
    const matchedBlock = activeBlocks.find(
      (block) => date >= block.startDate && date <= block.endDate,
    )
    if (matchedBlock) {
      const prev = segments[segments.length - 1]
      if (prev && prev.kind === 'block' && prev.block.id === matchedBlock.id) {
        prev.span += 1
        prev.endDate = date
      } else {
        segments.push({
          kind: 'block',
          startDate: date,
          endDate: date,
          span: 1,
          block: matchedBlock,
        })
      }
      continue
    }

    const matchedAssignment = activeAssignments.find((assignment) =>
      assignmentCoversDate(assignment, date),
    )
    if (matchedAssignment) {
      const prev = segments[segments.length - 1]
      if (prev && prev.kind === 'assignment' && prev.assignment.id === matchedAssignment.id) {
        prev.span += 1
        prev.endDate = date
      } else {
        segments.push({
          kind: 'assignment',
          startDate: date,
          endDate: date,
          span: 1,
          assignment: matchedAssignment,
        })
      }
      continue
    }

    const outsideOperational = Boolean((opFrom && date < opFrom) || (opUntil && date > opUntil))
    if (outsideOperational) {
      segments.push({ kind: 'inactive', date, span: 1 })
      continue
    }

    segments.push({ kind: 'empty', date, span: 1 })
  }

  return segments
}

export function formatViWeekday(isoDate: string): string {
  const ms = Date.parse(`${isoDate}T00:00:00Z`)
  if (!Number.isFinite(ms)) return ''
  return VI_WEEKDAYS[new Date(ms).getUTCDay()] ?? ''
}

export function isWeekendIso(isoDate: string): boolean {
  const ms = Date.parse(`${isoDate}T00:00:00Z`)
  if (!Number.isFinite(ms)) return false
  const day = new Date(ms).getUTCDay()
  return day === 0 || day === 6
}

export function formatDayMonth(isoDate: string): string {
  const parts = isoDate.split('-')
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : isoDate
}

export function formatFullViDate(isoDate: string): string {
  const parts = isoDate.split('-')
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoDate
}
