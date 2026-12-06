import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { ArrowRightOutlined } from '@ant-design/icons'
import type { z } from 'zod'
import type { dashboardSchema } from '../api/dashboard-api'

type FinanceDashboardData = z.infer<typeof dashboardSchema>

const CHART_PALETTE = {
  track: 'var(--border, #e6efec)',
  platform: 'var(--teal, #0b5f53)',
  owner: 'var(--chart-confirmed, #4e9b86)',
  booked: '#8bc4b5',
  collected: 'var(--chart-confirmed, #4e9b86)',
  completed: 'var(--success, #0f7a5f)',
  share: 'var(--teal, #0b5f53)',
  paused: '#d97706',
} as const

const money = (value: number) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value)

const formatPercent = (part: number, total: number) => {
  if (total <= 0) return '0%'
  const pct = (part / total) * 100
  return `${pct >= 10 || pct === 0 ? pct.toFixed(0) : pct.toFixed(1)}%`
}

export function RevenueCharts({
  data,
  isAdmin,
  compact = false,
}: {
  data: FinanceDashboardData
  isAdmin: boolean
  compact?: boolean
}) {
  const [hoveredSlice, setHoveredSlice] = useState<'platform' | 'owner' | null>(null)
  const [pinnedSlice, setPinnedSlice] = useState<'platform' | 'owner' | null>(null)

  const activeSlice = hoveredSlice ?? pinnedSlice
  const splitTotal = data.platformAmount + data.ownerAmount
  const radius = 56
  const circumference = 2 * Math.PI * radius
  const platformRatio = splitTotal > 0 ? data.platformAmount / splitTotal : 0
  const ownerRatio = splitTotal > 0 ? data.ownerAmount / splitTotal : 0
  const platformDash = platformRatio * circumference
  const ownerDash = ownerRatio * circumference

  const defaultSlice: 'platform' | 'owner' = isAdmin ? 'platform' : 'owner'
  const focusedSlice = activeSlice ?? defaultSlice
  const focusedRatio = focusedSlice === 'platform' ? platformRatio : ownerRatio
  const focusedLabel =
    focusedSlice === 'platform'
      ? isAdmin
        ? 'Nền tảng'
        : 'Hoa hồng'
      : isAdmin
        ? 'Chủ khách sạn'
        : 'Bạn hưởng'

  const togglePinnedSlice = (slice: 'platform' | 'owner') => {
    setPinnedSlice((current) => (current === slice ? null : slice))
  }

  const maxFlow = Math.max(data.bookedAmount, data.collectedAmount, data.completedAmount, 1)
  const flowBars = [
    {
      key: 'booked',
      label: 'Tổng giá trị đặt phòng',
      value: data.bookedAmount,
      color: CHART_PALETTE.booked,
      delay: '0ms',
    },
    {
      key: 'collected',
      label: 'Tiền khách đã thanh toán',
      value: data.collectedAmount,
      color: CHART_PALETTE.collected,
      delay: '80ms',
    },
    {
      key: 'completed',
      label: 'Doanh thu lưu trú hoàn thành',
      value: data.completedAmount,
      color: CHART_PALETTE.completed,
      delay: '160ms',
    },
    {
      key: 'share',
      label: isAdmin ? 'Hoa hồng nền tảng' : 'Khoản bạn được hưởng',
      value: isAdmin ? data.platformAmount : data.ownerAmount,
      color: CHART_PALETTE.share,
      delay: '240ms',
    },
  ]

  const topContracts = [...data.contracts]
    .sort((a, b) => b.completedAmount - a.completedAmount)
    .slice(0, 6)
  const maxContractTotal = Math.max(...topContracts.map((c) => c.platformAmount + c.ownerAmount), 1)

  const openHotelsCount = data.hotels.filter((h) => h.acceptingBookings).length
  const pausedHotelsCount = data.hotels.length - openHotelsCount
  const totalHotels = data.hotels.length

  const showContractsChart = !compact || topContracts.length > 0
  const showBottomRow = showContractsChart || data.hotels.length > 0
  const donutAriaLabel =
    splitTotal === 0
      ? 'Chưa có dữ liệu phân chia doanh thu'
      : `Biểu đồ tỷ trọng phân chia doanh thu: ${isAdmin ? 'Nền tảng' : 'Hoa hồng nền tảng'} ${formatPercent(data.platformAmount, splitTotal)} (${money(data.platformAmount)}), ${isAdmin ? 'Chủ khách sạn' : 'Bạn hưởng'} ${formatPercent(data.ownerAmount, splitTotal)} (${money(data.ownerAmount)})`

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Donut Chart: Revenue Split */}
        <div
          className="lg:col-span-5 rounded-xl border border-admin-border bg-admin-surface-soft p-4 flex flex-col justify-between gap-4 dash-enter"
          style={{ '--dash-delay': '60ms' } as CSSProperties}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="finance-card-title">Tỷ trọng phân chia doanh thu</h3>
              <p className="text-xs text-admin-muted mt-0.5 mb-0">
                Tổng giá trị đã chốt hoa hồng:{' '}
                <span className="font-semibold text-admin-ink tabular-nums">{money(splitTotal)}</span>
              </p>
            </div>
          </div>

          {splitTotal === 0 ? (
            <div className="flex flex-col items-center justify-center py-5 text-center gap-2.5">
              <svg viewBox="0 0 160 160" className="w-32 h-32" role="img" aria-label={donutAriaLabel}>
                <circle cx="80" cy="80" r={radius} fill="none" stroke={CHART_PALETTE.track} strokeWidth="18" />
                <text x="80" y="84" textAnchor="middle" className="fill-admin-muted text-xs font-medium">
                  0%
                </text>
              </svg>
              <span className="text-xs text-admin-muted">
                Chưa có đơn đã trả phòng để tính phân chia hoa hồng.
              </span>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="relative w-40 h-40 shrink-0">
                <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90" role="img" aria-label={donutAriaLabel}>
                  <circle cx="80" cy="80" r={radius} fill="none" stroke={CHART_PALETTE.track} strokeWidth="18" />
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke={CHART_PALETTE.platform}
                    strokeWidth={activeSlice === 'platform' ? 21 : 18}
                    strokeDasharray={`${platformDash} ${circumference}`}
                    strokeDashoffset={0}
                    opacity={activeSlice && activeSlice !== 'platform' ? 0.45 : 1}
                    className="chart-donut-arc cursor-pointer"
                    onMouseEnter={() => setHoveredSlice('platform')}
                    onMouseLeave={() => setHoveredSlice(null)}
                    onClick={() => togglePinnedSlice('platform')}
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke={CHART_PALETTE.owner}
                    strokeWidth={activeSlice === 'owner' ? 21 : 18}
                    strokeDasharray={`${ownerDash} ${circumference}`}
                    strokeDashoffset={-platformDash}
                    opacity={activeSlice && activeSlice !== 'owner' ? 0.45 : 1}
                    className="chart-donut-arc cursor-pointer"
                    onMouseEnter={() => setHoveredSlice('owner')}
                    onMouseLeave={() => setHoveredSlice(null)}
                    onClick={() => togglePinnedSlice('owner')}
                  />
                </svg>
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-3"
                  aria-live="polite"
                >
                  <span className="text-xl font-bold text-admin-ink tabular-nums leading-none">
                    {(focusedRatio * 100).toFixed(1)}%
                  </span>
                  <span className="text-[11px] font-medium text-admin-muted mt-1">{focusedLabel}</span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-2.5 min-w-0">
                <button
                  type="button"
                  aria-pressed={pinnedSlice === 'platform'}
                  onMouseEnter={() => setHoveredSlice('platform')}
                  onMouseLeave={() => setHoveredSlice(null)}
                  onFocus={() => setHoveredSlice('platform')}
                  onBlur={() => setHoveredSlice(null)}
                  onClick={() => togglePinnedSlice('platform')}
                  className={`w-full min-h-[44px] text-left rounded-lg border px-3 py-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-admin-teal focus-visible:outline-offset-2 ${
                    activeSlice === 'platform'
                      ? 'border-admin-teal bg-admin-teal-tint'
                      : 'border-admin-border bg-white hover:border-admin-border-strong'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-admin-ink-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-admin-teal shrink-0" aria-hidden="true" />
                      <span>{isAdmin ? 'Doanh thu nền tảng' : 'Hoa hồng nền tảng'}</span>
                    </span>
                    <span className="font-semibold text-admin-teal tabular-nums">
                      {formatPercent(data.platformAmount, splitTotal)}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-admin-ink tabular-nums mt-1">
                    {money(data.platformAmount)}
                  </div>
                </button>

                <button
                  type="button"
                  aria-pressed={pinnedSlice === 'owner'}
                  onMouseEnter={() => setHoveredSlice('owner')}
                  onMouseLeave={() => setHoveredSlice(null)}
                  onFocus={() => setHoveredSlice('owner')}
                  onBlur={() => setHoveredSlice(null)}
                  onClick={() => togglePinnedSlice('owner')}
                  className={`w-full min-h-[44px] text-left rounded-lg border px-3 py-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-admin-teal focus-visible:outline-offset-2 ${
                    activeSlice === 'owner'
                      ? 'border-admin-teal bg-admin-teal-tint'
                      : 'border-admin-border bg-white hover:border-admin-border-strong'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-admin-ink-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CHART_PALETTE.owner }}
                        aria-hidden="true"
                      />
                      <span>{isAdmin ? 'Khoản chủ khách sạn hưởng' : 'Doanh thu của bạn'}</span>
                    </span>
                    <span className="font-semibold text-admin-success tabular-nums">
                      {formatPercent(data.ownerAmount, splitTotal)}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-admin-ink tabular-nums mt-1">
                    {money(data.ownerAmount)}
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Horizontal Comparison Bar Chart: Cashflow & Booking Scale */}
        <div
          className="lg:col-span-7 rounded-xl border border-admin-border bg-admin-surface-soft p-4 flex flex-col justify-between gap-4 dash-enter"
          style={{ '--dash-delay': '120ms' } as CSSProperties}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="finance-card-title">Dòng tiền &amp; quy mô đặt phòng</h3>
              <p className="text-xs text-admin-muted mt-0.5 mb-0">
                So sánh giá trị đặt phòng, thực thu và doanh thu hoàn thành
              </p>
            </div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-admin-teal-tint text-admin-teal border border-admin-teal-border tabular-nums">
              {data.bookingCount} đơn đặt phòng
            </span>
          </div>

          <div className="space-y-3.5" role="list" aria-label="Biểu đồ dòng tiền và quy mô đặt phòng">
            {flowBars.map((bar) => {
              const widthPct =
                data.bookedAmount === 0 && data.collectedAmount === 0 && data.completedAmount === 0
                  ? 0
                  : Math.max((bar.value / maxFlow) * 100, bar.value > 0 ? 3 : 0)
              return (
                <div key={bar.key} role="listitem" className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs">
                    <span className="font-medium text-admin-ink-2">{bar.label}</span>
                    <span className="font-semibold text-admin-ink tabular-nums shrink-0">
                      {money(bar.value)}
                      <span className="text-admin-muted font-normal ml-1.5">
                        ({formatPercent(bar.value, maxFlow)})
                      </span>
                    </span>
                  </div>
                  <div
                    className="h-2.5 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: CHART_PALETTE.track }}
                    role="img"
                    aria-label={`${bar.label}: ${money(bar.value)} (${formatPercent(bar.value, maxFlow)})`}
                  >
                    <div
                      className="h-full rounded-full chart-bar-grow"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: bar.color,
                        '--bar-delay': bar.delay,
                      } as CSSProperties}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Bottom Analytics Row: Contract Split + Hotel Sales Status */}
      {showBottomRow && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {showContractsChart && (
            <div
              className="lg:col-span-8 rounded-xl border border-admin-border bg-admin-surface-soft p-4 space-y-3.5 dash-enter"
              style={{ '--dash-delay': '180ms' } as CSSProperties}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="finance-card-title">Phân bổ theo hợp đồng</h3>
                  <p className="text-xs text-admin-muted mt-0.5 mb-0">
                    Top hợp đồng theo doanh thu đã hoàn thành
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-admin-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-admin-teal" aria-hidden="true" />
                    <span>Nền tảng</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-sm"
                      style={{ backgroundColor: CHART_PALETTE.owner }}
                      aria-hidden="true"
                    />
                    <span>Chủ khách sạn</span>
                  </span>
                </div>
              </div>

              {topContracts.length === 0 ? (
                <p className="text-xs text-admin-muted py-3 m-0">
                  Chưa có hợp đồng phát sinh doanh thu hoàn thành.
                </p>
              ) : (
                <div className="space-y-3">
                  {topContracts.map((contract, idx) => {
                    const total = contract.platformAmount + contract.ownerAmount
                    const barTotalWidth = total > 0 ? Math.max((total / maxContractTotal) * 100, 4) : 0
                    const platformShare = total > 0 ? (contract.platformAmount / total) * 100 : 0
                    const ownerShare = total > 0 ? (contract.ownerAmount / total) * 100 : 0
                    return (
                      <div key={`${contract.contractId}-${contract.commissionRate}`} className="space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                          <div className="min-w-0 flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-admin-ink font-mono">
                              {contract.contractCode}
                            </span>
                            <span
                              className="text-admin-muted truncate max-w-[200px]"
                              title={contract.hotelName}
                            >
                              {contract.hotelName}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-admin-teal-tint text-admin-teal font-medium text-[10.5px] tabular-nums">
                              {contract.commissionRate}% · {contract.completedBookingCount} đơn
                            </span>
                          </div>
                          <span className="font-semibold text-admin-ink tabular-nums shrink-0">
                            {money(total)}
                          </span>
                        </div>
                        <div
                          className="h-2.5 w-full rounded-full overflow-hidden"
                          style={{ backgroundColor: CHART_PALETTE.track }}
                          role="img"
                          aria-label={`${contract.contractCode}: Nền tảng ${money(contract.platformAmount)}, Chủ khách sạn ${money(contract.ownerAmount)}`}
                        >
                          <div
                            className="h-full flex rounded-full overflow-hidden chart-bar-grow"
                            style={{
                              width: `${barTotalWidth}%`,
                              '--bar-delay': `${idx * 70}ms`,
                            } as CSSProperties}
                          >
                            <div className="h-full bg-admin-teal" style={{ width: `${platformShare}%` }} />
                            <div
                              className="h-full"
                              style={{ width: `${ownerShare}%`, backgroundColor: CHART_PALETTE.owner }}
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-admin-muted tabular-nums">
                          <span>Nền tảng: {money(contract.platformAmount)}</span>
                          <span>Chủ khách sạn: {money(contract.ownerAmount)}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {data.hotels.length > 0 && (
            <div
              className={`${showContractsChart ? 'lg:col-span-4' : 'lg:col-span-12'} rounded-xl border border-admin-border bg-admin-surface-soft p-4 flex flex-col justify-between gap-4 dash-enter`}
              style={{ '--dash-delay': '240ms' } as CSSProperties}
            >
              <div>
                <h3 className="finance-card-title">Trạng thái mở bán khách sạn</h3>
                <p className="text-xs text-admin-muted mt-0.5 mb-0">
                  Tổng {totalHotels} khách sạn trong phạm vi theo dõi
                </p>
              </div>

              <div className="space-y-4">
                <div
                  className="h-3.5 w-full rounded-full overflow-hidden flex"
                  style={{ backgroundColor: CHART_PALETTE.track }}
                  role="img"
                  aria-label={`Trạng thái mở bán: ${openHotelsCount} đang mở bán (${formatPercent(openHotelsCount, totalHotels)}), ${pausedHotelsCount} đã ngừng bán (${formatPercent(pausedHotelsCount, totalHotels)})`}
                >
                  {openHotelsCount > 0 && (
                    <div
                      className="h-full chart-bar-grow"
                      style={{
                        width: `${(openHotelsCount / totalHotels) * 100}%`,
                        backgroundColor: CHART_PALETTE.completed,
                        '--bar-delay': '100ms',
                      } as CSSProperties}
                    />
                  )}
                  {pausedHotelsCount > 0 && (
                    <div
                      className="h-full chart-bar-grow"
                      style={{
                        width: `${(pausedHotelsCount / totalHotels) * 100}%`,
                        backgroundColor: CHART_PALETTE.paused,
                        '--bar-delay': '180ms',
                      } as CSSProperties}
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg border border-admin-success-border bg-admin-success-soft px-3 py-2.5">
                    <div className="text-[11px] font-medium text-admin-success">Đang mở bán</div>
                    <div className="text-xl font-bold text-admin-teal-dark tabular-nums mt-0.5">
                      {openHotelsCount}
                      <span className="text-xs font-medium text-admin-success ml-1.5">
                        ({formatPercent(openHotelsCount, totalHotels)})
                      </span>
                    </div>
                  </div>
                  {pausedHotelsCount > 0 ? (
                    <Link
                      to="/hotels"
                      className="rounded-lg border border-admin-warning-border bg-admin-warning-soft hover:border-admin-warning-ink px-3 py-2.5 no-underline transition-colors focus-visible:outline-2 focus-visible:outline-admin-teal focus-visible:outline-offset-2 block"
                    >
                      <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-admin-warning-ink">
                        <span>Đã ngừng bán</span>
                        <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
                      </div>
                      <div className="text-xl font-bold text-admin-warning-ink tabular-nums mt-0.5">
                        {pausedHotelsCount}
                        <span className="text-xs font-medium text-admin-warning-ink ml-1.5">
                          ({formatPercent(pausedHotelsCount, totalHotels)})
                        </span>
                      </div>
                    </Link>
                  ) : (
                    <div className="rounded-lg border border-admin-warning-border bg-admin-warning-soft px-3 py-2.5">
                      <div className="text-[11px] font-medium text-admin-warning-ink">Đã ngừng bán</div>
                      <div className="text-xl font-bold text-admin-warning-ink tabular-nums mt-0.5">
                        {pausedHotelsCount}
                        <span className="text-xs font-medium text-admin-warning-ink ml-1.5">
                          ({formatPercent(pausedHotelsCount, totalHotels)})
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
