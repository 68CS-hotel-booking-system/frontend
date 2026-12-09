import { vnTodayIso } from './business-time'

export const cancellationPolicyTypes = ['FLEXIBLE', 'MODERATE', 'NON_REFUNDABLE'] as const
export type CancellationPolicyType = (typeof cancellationPolicyTypes)[number]

export interface CancellationPolicyConfig {
  cancellationPolicy: CancellationPolicyType
  freeCancellationHours: number
  partialRefundHours: number
  partialRefundPercent: number
}

export const defaultCancellationPolicyConfig: CancellationPolicyConfig = {
  cancellationPolicy: 'FLEXIBLE',
  freeCancellationHours: 24,
  partialRefundHours: 0,
  partialRefundPercent: 0,
}

export function cancellationPolicyDefaults(type: CancellationPolicyType): CancellationPolicyConfig {
  switch (type) {
    case 'FLEXIBLE':
      return { cancellationPolicy: 'FLEXIBLE', freeCancellationHours: 24, partialRefundHours: 0, partialRefundPercent: 0 }
    case 'MODERATE':
      return { cancellationPolicy: 'MODERATE', freeCancellationHours: 168, partialRefundHours: 48, partialRefundPercent: 50 }
    case 'NON_REFUNDABLE':
      return { cancellationPolicy: 'NON_REFUNDABLE', freeCancellationHours: 0, partialRefundHours: 0, partialRefundPercent: 0 }
  }
}

export function normalizePolicyConfig(policy?: Partial<CancellationPolicyConfig> | null): CancellationPolicyConfig {
  const type = policy?.cancellationPolicy ?? 'FLEXIBLE'
  const fallback = cancellationPolicyDefaults(type)
  return {
    cancellationPolicy: type,
    freeCancellationHours: policy?.freeCancellationHours ?? fallback.freeCancellationHours,
    partialRefundHours: policy?.partialRefundHours ?? fallback.partialRefundHours,
    partialRefundPercent: policy?.partialRefundPercent ?? fallback.partialRefundPercent,
  }
}

export function cancellationPolicyLabel(type?: string | null): string {
  switch (type) {
    case 'FLEXIBLE':
      return 'Linh hoạt'
    case 'MODERATE':
      return 'Hoàn theo bậc'
    case 'NON_REFUNDABLE':
      return 'Không hoàn tiền'
    default:
      return type || 'Linh hoạt'
  }
}

export function formatHourDuration(hours: number): string {
  if (hours >= 24 && hours % 24 === 0) {
    const days = hours / 24
    return `${days} ngày (${hours} giờ)`
  }
  return `${hours} giờ`
}

export interface CancellationPolicyTier {
  key: string
  refundLabel: string
  tone: 'full' | 'partial' | 'none'
  condition: string
}

export function getHotelCancellationTiers(policy?: Partial<CancellationPolicyConfig> | null): CancellationPolicyTier[] {
  const cfg = normalizePolicyConfig(policy)
  switch (cfg.cancellationPolicy) {
    case 'FLEXIBLE':
      return [
        {
          key: 'full',
          refundLabel: 'Hoàn 100%',
          tone: 'full',
          condition: `Hủy trước giờ nhận phòng ít nhất ${formatHourDuration(cfg.freeCancellationHours)} (hoàn qua VNPay)`,
        },
        {
          key: 'none',
          refundLabel: 'Hoàn 0%',
          tone: 'none',
          condition: 'Sau mốc này hoặc không đến nhận phòng (No-show)',
        },
      ]
    case 'MODERATE':
      return [
        {
          key: 'full',
          refundLabel: 'Hoàn 100%',
          tone: 'full',
          condition: `Trước giờ nhận phòng từ ${formatHourDuration(cfg.freeCancellationHours)}`,
        },
        {
          key: 'partial',
          refundLabel: `Hoàn ${cfg.partialRefundPercent}%`,
          tone: 'partial',
          condition: `Từ ${formatHourDuration(cfg.partialRefundHours)} đến dưới ${formatHourDuration(cfg.freeCancellationHours)} · giữ phí ${100 - cfg.partialRefundPercent}%`,
        },
        {
          key: 'none',
          refundLabel: 'Hoàn 0%',
          tone: 'none',
          condition: `Dưới ${formatHourDuration(cfg.partialRefundHours)} hoặc không đến (No-show)`,
        },
      ]
    case 'NON_REFUNDABLE':
      return [
        {
          key: 'none',
          refundLabel: 'Hoàn 0%',
          tone: 'none',
          condition: 'Không hoàn tiền sau khi thanh toán thành công (ở mọi thời điểm trước khi nhận phòng và khi No-show)',
        },
      ]
  }
}

export function formatCompactHourDuration(hours: number): string {
  if (hours >= 48 && hours % 24 === 0) {
    return `${hours / 24} ngày`
  }
  return `${hours} giờ`
}

export function summarizeHotelCancellationPolicy(policy?: Partial<CancellationPolicyConfig> | null): string {
  const cfg = normalizePolicyConfig(policy)
  switch (cfg.cancellationPolicy) {
    case 'FLEXIBLE':
      return `Hoàn 100% trước giờ nhận phòng ít nhất ${formatCompactHourDuration(cfg.freeCancellationHours)}`
    case 'MODERATE':
      return `Hoàn 100% trước ${formatCompactHourDuration(cfg.freeCancellationHours)} · Hoàn ${cfg.partialRefundPercent}% trước ${formatCompactHourDuration(cfg.partialRefundHours)}`
    case 'NON_REFUNDABLE':
      return 'Không hoàn tiền sau khi thanh toán thành công'
  }
}

export function describeHotelCancellationPolicy(policy?: Partial<CancellationPolicyConfig> | null): string {
  const cfg = normalizePolicyConfig(policy)
  switch (cfg.cancellationPolicy) {
    case 'FLEXIBLE':
      return `Hủy trước giờ nhận phòng tiêu chuẩn ít nhất ${formatHourDuration(cfg.freeCancellationHours)} để được hoàn 100% số tiền thực trả qua VNPay. Sau mốc này hoặc không đến nhận phòng (No-show): hoàn 0%.`
    case 'MODERATE':
      return `Hủy trước giờ nhận phòng tiêu chuẩn từ ${formatHourDuration(cfg.freeCancellationHours)}: hoàn 100%. Từ ${formatHourDuration(cfg.partialRefundHours)} đến dưới ${formatHourDuration(cfg.freeCancellationHours)}: hoàn ${cfg.partialRefundPercent}% (giữ phí ${100 - cfg.partialRefundPercent}%). Dưới ${formatHourDuration(cfg.partialRefundHours)} hoặc No-show: hoàn 0%.`
    case 'NON_REFUNDABLE':
      return 'Không hoàn tiền sau khi thanh toán thành công (0% ở mọi thời điểm trước khi nhận phòng và khi No-show).'
  }
}

const vnDateTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
})

export function formatVnDateTime(isoOrMs: string | number): string {
  const ms = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs)
  if (!Number.isFinite(ms)) return ''
  return vnDateTimeFormatter.format(ms)
}

export function computeCheckInInstantMs(checkInDate: string, checkInTime = '14:00'): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checkInDate)) return null
  const hhmm = checkInTime.slice(0, 5)
  if (!/^\d{2}:\d{2}$/.test(hhmm)) return null
  const ms = Date.parse(`${checkInDate}T${hhmm}:00+07:00`)
  return Number.isFinite(ms) ? ms : null
}

export function computePolicyDeadlines(
  policy: Partial<CancellationPolicyConfig> | null | undefined,
  checkInDate: string,
  checkInTime: string,
  nowMs: number,
): {
  config: CancellationPolicyConfig
  freeUntilMs: number | null
  partialUntilMs: number | null
  isPastFreeWindow: boolean
  isSameDayBooking: boolean
  isNonRefundableNow: boolean
} {
  const config = normalizePolicyConfig(policy)
  const isSameDayBooking = checkInDate === vnTodayIso(new Date(nowMs))
  const checkInMs = computeCheckInInstantMs(checkInDate, checkInTime)
  if (checkInMs === null) {
    const isNonRefundableNow = config.cancellationPolicy === 'NON_REFUNDABLE'
    return { config, freeUntilMs: null, partialUntilMs: null, isPastFreeWindow: isNonRefundableNow, isSameDayBooking, isNonRefundableNow }
  }
  const freeUntilMs =
    (config.cancellationPolicy === 'FLEXIBLE' || config.cancellationPolicy === 'MODERATE') && config.freeCancellationHours > 0
      ? checkInMs - config.freeCancellationHours * 3_600_000
      : null
  const partialUntilMs =
    config.cancellationPolicy === 'MODERATE' && config.partialRefundHours > 0
      ? checkInMs - config.partialRefundHours * 3_600_000
      : null
  const isPastFreeWindow = freeUntilMs === null || nowMs >= freeUntilMs
  const isNonRefundableNow =
    config.cancellationPolicy === 'NON_REFUNDABLE'
    || (isPastFreeWindow && (partialUntilMs === null || nowMs >= partialUntilMs))
  return { config, freeUntilMs, partialUntilMs, isPastFreeWindow, isSameDayBooking, isNonRefundableNow }
}
