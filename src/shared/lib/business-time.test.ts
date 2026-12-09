import { describe, expect, it } from 'vitest'
import {
  addIsoDays,
  defaultBookableStayRange,
  earliestBookableCheckInDate,
  isPastSameDayBookingCutoff,
  vnTodayIso,
} from './business-time'

describe('business-time (Asia/Ho_Chi_Minh 22:00 cutoff)', () => {
  it('allows same-day check-in before 22:00 VN time', () => {
    const at1700 = new Date('2026-12-09T10:00:00Z') // 17:00 VN
    const at2159 = new Date('2026-12-09T14:59:59Z') // 21:59:59 VN

    expect(vnTodayIso(at1700)).toBe('2026-12-09')
    expect(isPastSameDayBookingCutoff(at1700)).toBe(false)
    expect(earliestBookableCheckInDate(at1700)).toBe('2026-12-09')
    expect(defaultBookableStayRange(at1700)).toEqual({ checkIn: '2026-12-09', checkOut: '2026-12-10' })

    expect(isPastSameDayBookingCutoff(at2159)).toBe(false)
    expect(earliestBookableCheckInDate(at2159)).toBe('2026-12-09')
  })

  it('pushes earliest bookable check-in to tomorrow starting at 22:00 VN time', () => {
    const at2200 = new Date('2026-12-09T15:00:00Z') // 22:00 VN
    const at2330 = new Date('2026-12-09T16:30:00Z') // 23:30 VN

    expect(vnTodayIso(at2200)).toBe('2026-12-09')
    expect(isPastSameDayBookingCutoff(at2200)).toBe(true)
    expect(earliestBookableCheckInDate(at2200)).toBe('2026-12-10')
    expect(defaultBookableStayRange(at2200)).toEqual({ checkIn: '2026-12-10', checkOut: '2026-12-11' })

    expect(isPastSameDayBookingCutoff(at2330)).toBe(true)
    expect(earliestBookableCheckInDate(at2330)).toBe('2026-12-10')
    expect(addIsoDays('2026-12-31', 1)).toBe('2027-01-01')
  })
})
