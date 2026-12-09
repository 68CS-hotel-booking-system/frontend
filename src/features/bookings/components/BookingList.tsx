import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  CalendarOutlined,
  EyeOutlined,
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { Alert, Button, Drawer, Empty, Input, Pagination, Select, Space, Table } from 'antd'
import { ComplaintForm } from '@/features/complaints'
import { BookingGuestReview } from '@/features/guest-reviews'
import { ErrorState } from '@/shared/ui/ErrorState'
import { PageLoading } from '@/shared/ui/PageLoading'
import { bookingStatuses, type BookingDetail, type BookingSummary } from '../api/booking-api'
import { useBooking, useBookings } from '../hooks/use-bookings'
import { bookingStatusLabels, bookingStatusStyles, formatBookingDate } from '../model/booking-display'
import { checkoutMoney as amount } from '../model/client-checkout'
import { StayOperations } from './StayOperations'

type DayFilter = 'all' | 'arrivals_today' | 'departures_today'

function getTodayVn(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function paymentStatusDisplay(status: string): { label: string; className: string } {
  if (['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'NO_SHOW'].includes(status)) {
    return { label: 'Đã thu VNPay', className: 'bg-[#ecfdf5] text-[#047857] border-[#a7f3d0]' }
  }
  if (status === 'PENDING_PAYMENT') {
    return { label: 'Chờ thanh toán VNPay', className: 'bg-[#fffbeb] text-[#b45309] border-[#fde68a]' }
  }
  return { label: 'Đã hủy / Hết hạn', className: 'bg-[#f1f5f9] text-[#475569] border-[#cbd5e1]' }
}

function BookingStatusPill({ status }: { status: string }) {
  const label = bookingStatusLabels[status] ?? status
  const style = bookingStatusStyles[status] ?? {
    badgeClass: 'bg-[#f1f5f9] text-[#475569] border-[#cbd5e1]',
    dotClass: 'bg-[#64748b]',
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${style.badgeClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dotClass}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  )
}

export function BookingList({ hotelId }: { hotelId?: string }) {
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [status, setStatus] = useState<string>()
  const [dayFilter, setDayFilter] = useState<DayFilter>('all')
  const [keyword, setKeyword] = useState('')
  const [selectedId, setSelectedId] = useState<string>()
  const query = useBookings({ page, size, status }, hotelId)

  const todayVn = getTodayVn()
  const rawItems = query.data?.content ?? []
  const totalElements = query.data?.totalElements ?? 0
  const arrivalsTodayCount = hotelId
    ? rawItems.filter((item) => item.status === 'CONFIRMED' && item.checkIn === todayVn).length
    : 0
  const departuresTodayCount = hotelId
    ? rawItems.filter((item) => item.status === 'CHECKED_IN' && item.checkOut === todayVn).length
    : 0

  const filteredItems = rawItems.filter((item) => {
    if (hotelId && dayFilter === 'arrivals_today' && !(item.status === 'CONFIRMED' && item.checkIn === todayVn)) {
      return false
    }
    if (hotelId && dayFilter === 'departures_today' && !(item.status === 'CHECKED_IN' && item.checkOut === todayVn)) {
      return false
    }
    if (keyword.trim()) {
      const q = keyword.trim().toLowerCase()
      return (
        item.bookingCode.toLowerCase().includes(q) ||
        (item.guestName ?? '').toLowerCase().includes(q) ||
        (item.bookerName ?? '').toLowerCase().includes(q)
      )
    }
    return true
  })

  const selectStatus = (nextStatus?: string) => {
    setStatus(nextStatus)
    setDayFilter('all')
    setPage(0)
  }

  return (
    <section
      className="rounded-2xl border border-[#dce7e3] bg-white p-4 sm:p-5 space-y-4 shadow-2xs dash-enter"
      aria-labelledby="booking-list-heading"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <h2 id="booking-list-heading" className="m-0 text-lg sm:text-xl font-bold text-[#12211d] tracking-[-0.02em]">
            {hotelId ? 'Đơn đặt phòng của khách sạn' : 'Đơn đặt phòng của tôi'}
          </h2>
          {query.data && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#eef8f5] text-[#0b5f53] border border-[#cfe5dd] tabular-nums">
              Tổng {totalElements} đơn
            </span>
          )}
        </div>
        <Button
          icon={<ReloadOutlined />}
          onClick={() => void query.refetch()}
          loading={query.isFetching}
          className="!rounded-xl"
        >
          Làm mới
        </Button>
      </div>

      {/* Quick Status Filter Chips */}
      <div className="flex items-center gap-2 pb-3 border-b border-[#edf2f0] overflow-x-auto whitespace-nowrap" role="group" aria-label="Lọc nhanh theo trạng thái đơn">
        <button
          type="button"
          aria-pressed={!status && dayFilter === 'all'}
          onClick={() => selectStatus(undefined)}
          style={!status && dayFilter === 'all' ? { color: '#ffffff' } : undefined}
          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer shrink-0 ${
            !status && dayFilter === 'all'
              ? 'bg-[#0b5f53] !text-white border-[#0b5f53]'
              : 'bg-[#f8fbfa] text-[#40564f] border-[#dce7e3] hover:border-[#0b5f53]/50 hover:text-[#0b5f53]'
          }`}
        >
          Tất cả
        </button>
        {hotelId ? (
          <>
            <button
              type="button"
              aria-pressed={dayFilter === 'arrivals_today'}
              onClick={() => {
                if (dayFilter === 'arrivals_today') {
                  selectStatus(undefined)
                } else {
                  setStatus('CONFIRMED')
                  setDayFilter('arrivals_today')
                  setPage(0)
                }
              }}
              style={dayFilter === 'arrivals_today' ? { color: '#ffffff' } : undefined}
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer shrink-0 ${
                dayFilter === 'arrivals_today'
                  ? 'bg-[#b45309] !text-white border-[#b45309]'
                  : 'bg-[#fffbeb] text-[#92400e] border-[#fde68a] hover:border-[#b45309]'
              }`}
            >
              Đến hôm nay ({arrivalsTodayCount})
            </button>
            <button
              type="button"
              aria-pressed={status === 'CHECKED_IN' && dayFilter === 'all'}
              onClick={() => selectStatus('CHECKED_IN')}
              style={status === 'CHECKED_IN' && dayFilter === 'all' ? { color: '#ffffff' } : undefined}
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer shrink-0 ${
                status === 'CHECKED_IN' && dayFilter === 'all'
                  ? 'bg-[#0b5f53] !text-white border-[#0b5f53]'
                  : 'bg-[#f8fbfa] text-[#40564f] border-[#dce7e3] hover:border-[#0b5f53]/50 hover:text-[#0b5f53]'
              }`}
            >
              Đang ở
            </button>
            <button
              type="button"
              aria-pressed={dayFilter === 'departures_today'}
              onClick={() => {
                if (dayFilter === 'departures_today') {
                  selectStatus(undefined)
                } else {
                  setStatus('CHECKED_IN')
                  setDayFilter('departures_today')
                  setPage(0)
                }
              }}
              style={dayFilter === 'departures_today' ? { color: '#ffffff' } : undefined}
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer shrink-0 ${
                dayFilter === 'departures_today'
                  ? 'bg-[#0b5f53] !text-white border-[#0b5f53]'
                  : 'bg-[#f8fbfa] text-[#40564f] border-[#dce7e3] hover:border-[#0b5f53]/50 hover:text-[#0b5f53]'
              }`}
            >
              Trả phòng hôm nay ({departuresTodayCount})
            </button>
          </>
        ) : (
          bookingStatuses.map((value) => {
            const active = status === value && dayFilter === 'all'
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => selectStatus(value)}
                style={active ? { color: '#ffffff' } : undefined}
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer shrink-0 ${
                  active
                    ? 'bg-[#0b5f53] !text-white border-[#0b5f53]'
                    : 'bg-[#f8fbfa] text-[#40564f] border-[#dce7e3] hover:border-[#0b5f53]/50 hover:text-[#0b5f53]'
                }`}
              >
                {bookingStatusLabels[value] ?? value}
              </button>
            )
          })
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <Input
          placeholder="Tìm theo mã đơn hoặc tên khách..."
          prefix={<SearchOutlined className="text-[#5f736e]" />}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          allowClear
          size="large"
          className="w-full sm:flex-1 rounded-xl"
        />
        <div className="flex items-center gap-2.5 shrink-0">
          <label htmlFor="booking-status" className="text-xs font-semibold text-[#40564f] shrink-0">
            Trạng thái
          </label>
          <Select
            id="booking-status"
            size="large"
            value={status}
            allowClear
            placeholder="Tất cả trạng thái"
            className="w-full sm:w-52"
            options={bookingStatuses.map((value) => ({ value, label: bookingStatusLabels[value] }))}
            onChange={(value) => selectStatus(value)}
          />
        </div>
        {(status || keyword || dayFilter !== 'all') && (
          <Button
            type="text"
            icon={<ReloadOutlined />}
            onClick={() => {
              setStatus(undefined)
              setDayFilter('all')
              setKeyword('')
              setPage(0)
            }}
            className="!text-[#0b5f53] font-semibold self-start sm:self-center shrink-0"
          >
            Đặt lại
          </Button>
        )}
      </div>

      {hotelId && arrivalsTodayCount > 0 && dayFilter !== 'arrivals_today' && (
        <div className="rounded-xl border border-[#fde68a] bg-[#fffbeb] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#92400e]">
            Có <strong>{arrivalsTodayCount}</strong> đơn đến hôm nay ({formatBookingDate(todayVn)}) cần Check-in trước 00:00.
          </span>
          <button
            type="button"
            onClick={() => {
              setStatus('CONFIRMED')
              setDayFilter('arrivals_today')
              setPage(0)
            }}
            className="bg-transparent border-0 p-0 text-xs font-semibold text-[#b45309] underline underline-offset-2 cursor-pointer"
          >
            Lọc đơn đến hôm nay
          </button>
        </div>
      )}

      {/* Content */}
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block">
            <Table<BookingSummary>
              rowKey="id"
              loading={query.isPending}
              dataSource={filteredItems}
              scroll={{ x: 760 }}
              locale={{ emptyText: 'Không có đơn đặt phòng phù hợp.' }}
              onRow={(record) => ({
                onClick: () => setSelectedId(record.id),
                className: 'cursor-pointer',
              })}
              columns={[
                {
                  title: 'Mã đơn',
                  dataIndex: 'bookingCode',
                  render: (code: string, item) => (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedId(item.id)
                      }}
                      className="font-mono text-xs font-bold text-[#0b5f53] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                    >
                      {code}
                    </button>
                  ),
                },
                {
                  title: 'Người nhận phòng',
                  render: (_, item) => (
                    <div className="min-w-0">
                      <div className="font-medium text-[#12211d] truncate max-w-[200px]">
                        {item.guestName ?? item.bookerName ?? 'Chưa có thông tin'}
                      </div>
                      <div className="text-[11.5px] text-[#5f736e] tabular-nums">
                        {item.adults} người lớn{item.children > 0 ? `, ${item.children} trẻ em` : ''}
                      </div>
                    </div>
                  ),
                },
                {
                  title: 'Lưu trú',
                  render: (_, item) => (
                    <div className="tabular-nums">
                      <div className="text-xs font-medium text-[#12211d] whitespace-nowrap">
                        {formatBookingDate(item.checkIn)} → {formatBookingDate(item.checkOut)}
                      </div>
                      <div className="text-[11.5px] text-[#5f736e] flex items-center gap-1.5">
                        <span>{item.nights} đêm</span>
                        {hotelId && item.checkIn === todayVn && item.status === 'CONFIRMED' && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#fffbeb] text-[#b45309] border border-[#fde68a] text-[11px] font-semibold">
                            Hôm nay
                          </span>
                        )}
                      </div>
                    </div>
                  ),
                },
                {
                  title: 'Tổng tiền',
                  align: 'right',
                  render: (_, item) => (
                    <span className="font-semibold text-[#12211d] tabular-nums whitespace-nowrap">
                      {amount(item.totalAmount, item.currency)}
                    </span>
                  ),
                },
                {
                  title: 'Trạng thái',
                  render: (_, item) => <BookingStatusPill status={item.status} />,
                },
                {
                  title: 'Thao tác',
                  align: 'right',
                  render: (_, item) => (
                    <Button
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedId(item.id)
                      }}
                      className="!rounded-lg !bg-[#eef8f5] !text-[#0b5f53] !border-[#cfe5dd] hover:!border-[#0b5f53] font-semibold text-xs"
                    >
                      Chi tiết
                    </Button>
                  ),
                },
              ]}
              pagination={{
                current: page + 1,
                pageSize: size,
                total: totalElements,
                showSizeChanger: true,
                onChange: (next, nextSize) => {
                  setPage(nextSize === size ? next - 1 : 0)
                  setSize(nextSize)
                },
              }}
            />
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden space-y-3">
            {query.isPending ? (
              <PageLoading />
            ) : filteredItems.length === 0 ? (
              <Empty description="Không có đơn đặt phòng phù hợp." />
            ) : (
              <>
                {filteredItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#dce7e3] bg-[#fafdfc] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className="font-mono text-xs font-bold text-[#0b5f53] hover:underline bg-transparent border-0 p-0 cursor-pointer text-left"
                      >
                        {item.bookingCode}
                      </button>
                      <BookingStatusPill status={item.status} />
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="flex items-center gap-1.5 font-medium text-[#12211d]">
                        <UserOutlined className="text-[#0b5f53]" />
                        <span className="truncate">{item.guestName ?? item.bookerName ?? 'Chưa có thông tin'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[#5f736e] tabular-nums">
                        <CalendarOutlined className="text-[#0b5f53]" />
                        <span>
                          {formatBookingDate(item.checkIn)} → {formatBookingDate(item.checkOut)} ({item.nights} đêm)
                        </span>
                        {hotelId && item.checkIn === todayVn && item.status === 'CONFIRMED' && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#fffbeb] text-[#b45309] border border-[#fde68a] text-[11px] font-semibold">
                            Hôm nay
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-[#5f736e] tabular-nums">
                        <TeamOutlined className="text-[#0b5f53]" />
                        <span>
                          {item.adults} người lớn{item.children > 0 ? `, ${item.children} trẻ em` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#edf2f0] flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#12211d] tabular-nums">
                        {amount(item.totalAmount, item.currency)}
                      </span>
                      <Button
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => setSelectedId(item.id)}
                        className="!rounded-lg !bg-[#eef8f5] !text-[#0b5f53] !border-[#cfe5dd] font-semibold text-xs"
                      >
                        Chi tiết
                      </Button>
                    </div>
                  </div>
                ))}

                {totalElements > size && (
                  <div className="flex justify-center pt-2">
                    <Pagination
                      current={page + 1}
                      pageSize={size}
                      total={totalElements}
                      showSizeChanger={false}
                      onChange={(next) => setPage(next - 1)}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}

      <BookingDetailsDrawer selectedId={selectedId} onClose={() => setSelectedId(undefined)} hotelId={hotelId} />
    </section>
  )
}

export function BookingDetailsDrawer({ selectedId, onClose, hotelId }: { selectedId?: string; onClose: () => void; hotelId?: string }) {
  const detail = useBooking(selectedId, hotelId)
  return (
    <Drawer
      title="Chi tiết đặt phòng"
      open={Boolean(selectedId)}
      onClose={onClose}
      size="min(736px, 100vw)"
      destroyOnHidden
      styles={{ wrapper: { background: '#ffffff' }, header: { background: '#ffffff' }, body: { background: '#ffffff' } }}
    >
      {detail.isPending ? (
        <PageLoading />
      ) : detail.isError ? (
        <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />
      ) : (
        detail.data && <BookingDetails key={detail.data.id} booking={detail.data} hotelId={hotelId} />
      )}
    </Drawer>
  )
}

function BookingDetails({ booking, hotelId }: { booking: BookingDetail; hotelId?: string }) {
  const [now, setNow] = useState(Date.now)
  const expiresAtMs = booking.expiresAt ? Date.parse(booking.expiresAt) : Number.NaN
  const hasPendingDeadline = booking.status === 'PENDING_PAYMENT' && Number.isFinite(expiresAtMs)
  const expiredHold = hasPendingDeadline && expiresAtMs <= now

  useEffect(() => {
    if (hotelId || !hasPendingDeadline || expiredHold) return
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(0, Math.min(expiresAtMs - Date.now(), 2_147_483_647)),
    )
    return () => window.clearTimeout(timer)
  }, [hotelId, hasPendingDeadline, expiredHold, expiresAtMs])

  const isCustomerCancelled =
    !hotelId && (booking.status === 'CANCELLED' || booking.status === 'EXPIRED' || expiredHold)
  const displayStatus = isCustomerCancelled ? 'CANCELLED' : booking.status
  const showPaymentDeadline =
    booking.status === 'PENDING_PAYMENT' && !expiredHold && Boolean(booking.expiresAt)

  if (hotelId) {
    const payment = paymentStatusDisplay(booking.status)
    return (
      <div className="space-y-5">
        {/* Compact Header */}
        <div className="pb-4 border-b border-[#e2ebe8] flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-base font-bold text-[#12211d]">{booking.bookingCode}</span>
              <BookingStatusPill status={displayStatus} />
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${payment.className}`}>
                {payment.label}
              </span>
            </div>
            <div className="text-xs text-[#40564f] flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <CalendarOutlined className="text-[#0b5f53]" />
                {formatBookingDate(booking.checkIn)} → {formatBookingDate(booking.checkOut)} ({booking.nights} đêm)
              </span>
              {(booking.standardCheckInTime || booking.standardCheckOutTime) && (
                <span className="text-[#5f736e]">
                  · {(booking.standardCheckInTime ?? '14:00').slice(0, 5)} – {(booking.standardCheckOutTime ?? '12:00').slice(0, 5)}
                </span>
              )}
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <div className="text-xs font-medium text-[#5f736e]">Tổng tiền</div>
            <div className="text-xl font-bold text-[#0b5f53] tabular-nums">
              {amount(booking.totalAmount, booking.currency)}
            </div>
          </div>
        </div>

        {/* Action-first Stay Operations */}
        <StayOperations booking={booking} hotelId={hotelId} />

        {/* Flat Room Summary */}
        <div className="pt-4 border-t border-[#e2ebe8] space-y-2.5">
          <h3 className="m-0 text-sm font-semibold text-[#12211d]">Phòng đã đặt</h3>
          <ul className="m-0 p-0 list-none divide-y divide-[#edf2f0]">
            {booking.items.map((item) => (
              <li key={item.id} className="py-2 first:pt-0 last:pb-0 space-y-1.5 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#12211d]">
                      {item.roomTypeName} × {item.quantity}
                    </div>
                    <div className="text-[#5f736e]">
                      {item.adults} người lớn{item.children > 0 ? `, ${item.children} trẻ em` : ''}
                    </div>
                  </div>
                  <div className="font-semibold text-[#12211d] tabular-nums shrink-0">
                    {amount(item.subtotalAmount, booking.currency)}
                  </div>
                </div>
                {item.nightlyPrices.length > 0 && (
                  <details className="text-[#40564f]">
                    <summary className="cursor-pointer font-medium hover:text-[#0b5f53] select-none">
                      Xem giá từng đêm ({item.nightlyPrices.length} đêm)
                    </summary>
                    <ul className="m-0 mt-1.5 pl-4 space-y-0.5 tabular-nums text-[#5f736e]">
                      {item.nightlyPrices.map((night) => (
                        <li key={night.stayDate}>
                          {formatBookingDate(night.stayDate)}: {amount(night.unitPrice, booking.currency)}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Flat Guest & Policy Summary */}
        <div className="pt-4 border-t border-[#e2ebe8] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <div className="font-semibold text-[#5f736e]">Người đặt</div>
            <div className="text-sm font-semibold text-[#12211d]">{booking.booker.fullName || 'Chưa có tên'}</div>
            {booking.booker.email && <div className="text-[#5f736e] break-all">{booking.booker.email}</div>}
            <div className="text-[#344a44] tabular-nums">{booking.booker.phone}</div>
          </div>

          <div className="space-y-1">
            <div className="font-semibold text-[#5f736e]">Người nhận phòng &amp; Chính sách</div>
            <div className="text-sm font-semibold text-[#12211d]">{booking.guest.fullName || 'Chưa có tên'}</div>
            <div className="text-[#344a44] tabular-nums">{booking.guest.phone}</div>
            {booking.cancellationPolicy && (
              <div className="text-[#5f736e] tabular-nums">
                Chính sách:{' '}
                {booking.cancellationPolicy === 'MODERATE'
                  ? `Hoàn theo bậc (${booking.partialRefundPercent ?? 50}%)`
                  : booking.cancellationPolicy === 'NON_REFUNDABLE'
                    ? 'Không hoàn tiền'
                    : 'Linh hoạt'}
              </div>
            )}
            <div className="pt-1">
              <Link
                to={`/refunds?bookingId=${encodeURIComponent(booking.id)}`}
                className="font-semibold text-[#0b5f53] hover:underline no-underline"
              >
                Xem hoàn tiền →
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      {/* Summary Header Card */}
      <div className="rounded-xl border border-[#dce7e3] bg-[#f7fbfa] p-4 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-base font-bold text-[#12211d]">{booking.bookingCode}</span>
            <BookingStatusPill status={displayStatus} />
          </div>
          <div className="text-xs text-[#5f736e] flex items-center gap-1.5 tabular-nums">
            <CalendarOutlined className="text-[#0b5f53]" />
            <span>
              {formatBookingDate(booking.checkIn)} → {formatBookingDate(booking.checkOut)} ({booking.nights} đêm)
            </span>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <div className="text-[11px] font-medium text-[#5f736e] uppercase tracking-wider">Tổng tiền</div>
          <div className="text-xl font-bold text-[#0b5f53] tabular-nums mt-0.5">
            {amount(booking.totalAmount, booking.currency)}
          </div>
        </div>
      </div>

      {/* Booker & Guest Info Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-[#dce7e3] bg-white p-3.5 space-y-1.5 text-xs">
          <div className="text-[11px] font-bold text-[#5f736e] uppercase tracking-wider">Người đặt</div>
          <div className="text-sm font-semibold text-[#12211d]">{booking.booker.fullName || 'Chưa có tên'}</div>
          {booking.booker.email && <div className="text-[#5f736e] break-all">{booking.booker.email}</div>}
          <div className="text-[#344a44] tabular-nums">{booking.booker.phone}</div>
        </div>

        <div className="rounded-xl border border-[#dce7e3] bg-white p-3.5 space-y-1.5 text-xs">
          <div className="text-[11px] font-bold text-[#5f736e] uppercase tracking-wider">Người nhận phòng &amp; Thanh toán</div>
          <div className="text-sm font-semibold text-[#12211d]">{booking.guest.fullName || 'Chưa có tên'}</div>
          <div className="text-[#344a44] tabular-nums">{booking.guest.phone}</div>
          {showPaymentDeadline && (
            <div className="text-[#5f736e] tabular-nums">
              Hạn thanh toán: {booking.expiresAt ? new Date(booking.expiresAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : 'Không có'}
            </div>
          )}
          {!hotelId && booking.status === 'PENDING_PAYMENT' && !expiredHold && (
            <div className="pt-1">
              <Link
                to={`/stays/${booking.hotelId}/booking/${booking.id}`}
                className="inline-flex items-center justify-center rounded-lg bg-[#ff385c] hover:bg-[#e31c5f] px-4 py-2 text-xs font-semibold text-white no-underline"
              >
                Tiếp tục thanh toán
              </Link>
            </div>
          )}
          {booking.cancellationPolicy && (
            <div className="space-y-0.5 text-[#5f736e] tabular-nums">
              <div>
                Chính sách hủy:{' '}
                {booking.cancellationPolicy === 'MODERATE'
                  ? `Hoàn theo bậc (${booking.partialRefundPercent ?? 50}%)`
                  : booking.cancellationPolicy === 'NON_REFUNDABLE'
                    ? 'Không hoàn tiền'
                    : 'Linh hoạt'}
              </div>
              {booking.freeCancellationUntil && (
                <div>
                  Hủy miễn phí 100% trước:{' '}
                  {new Date(booking.freeCancellationUntil).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                </div>
              )}
              {booking.cancellationPolicy === 'MODERATE' && booking.partialRefundUntil && (
                <div>
                  Hoàn {booking.partialRefundPercent ?? 50}% trước:{' '}
                  {new Date(booking.partialRefundUntil).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                </div>
              )}
              {booking.status === 'CANCELLED' &&
                (booking.cancellationFeeAmount !== undefined || booking.refundAmount !== undefined) && (
                  <div className="font-medium text-[#12211d]">
                    Phí hủy: {amount(booking.cancellationFeeAmount ?? 0, booking.currency)} · Hoàn tiền:{' '}
                    {amount(booking.refundAmount ?? 0, booking.currency)}
                  </div>
                )}
            </div>
          )}
        </div>
      </div>

      {/* Room Line Items */}
      <div className="rounded-xl border border-[#dce7e3] overflow-hidden">
        <Table
          dataSource={booking.items}
          rowKey="id"
          pagination={false}
          size="small"
          scroll={{ x: 'max-content' }}
          columns={[
            { title: 'Hạng phòng', dataIndex: 'roomTypeName' },
            { title: 'Số phòng', dataIndex: 'quantity', align: 'center' },
            { title: 'Khách', render: (_, item) => `${item.adults} người lớn, ${item.children} trẻ em` },
            { title: 'Thành tiền', align: 'right', render: (_, item) => amount(item.subtotalAmount, booking.currency) },
          ]}
          expandable={{
            expandedRowRender: (item) => (
              <div className="space-y-1 text-xs text-[#344a44]">
                <div className="font-semibold text-[#12211d]">Giá từng đêm:</div>
                <ul className="m-0 pl-4 space-y-0.5 tabular-nums">
                  {item.nightlyPrices.map((night) => (
                    <li key={night.stayDate}>
                      {formatBookingDate(night.stayDate)}: {amount(night.unitPrice, booking.currency)}
                    </li>
                  ))}
                </ul>
              </div>
            ),
          }}
        />
      </div>

      {booking.status === 'CHECKED_OUT' && <BookingGuestReview bookingId={booking.id} />}
      <Alert
        type="info"
        title="Cần hỗ trợ về đơn này?"
        description="Gửi khiếu nại để hệ thống tiếp nhận và theo dõi xử lý. Điều kiện gửi được kiểm tra theo trạng thái đơn."
      />
      <ComplaintForm bookingId={booking.id} />
    </Space>
  )
}
