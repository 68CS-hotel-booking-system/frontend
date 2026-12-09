export const SAME_DAY_BOOKING_CUTOFF_HOUR = 22
export const SAME_DAY_CUTOFF_MESSAGE =
  'Đã quá 22:00 — không thể đặt phòng nhận ngay trong hôm nay. Vui lòng chọn ngày nhận phòng từ ngày mai.'

export function vnTodayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function vnCurrentHour(now: Date = new Date()): number {
  const hourStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    hour12: false,
  }).format(now)
  const parsed = Number.parseInt(hourStr, 10)
  return parsed === 24 ? 0 : parsed
}

export function addIsoDays(isoDate: string, days: number): string {
  const ms = Date.parse(`${isoDate}T00:00:00Z`)
  if (!Number.isFinite(ms)) return isoDate
  return new Date(ms + days * 86_400_000).toISOString().slice(0, 10)
}

export function isPastSameDayBookingCutoff(now: Date = new Date()): boolean {
  return vnCurrentHour(now) >= SAME_DAY_BOOKING_CUTOFF_HOUR
}

export function earliestBookableCheckInDate(now: Date = new Date()): string {
  const today = vnTodayIso(now)
  return isPastSameDayBookingCutoff(now) ? addIsoDays(today, 1) : today
}

export function defaultBookableStayRange(now: Date = new Date()): { checkIn: string; checkOut: string } {
  const checkIn = earliestBookableCheckInDate(now)
  return { checkIn, checkOut: addIsoDays(checkIn, 1) }
}
