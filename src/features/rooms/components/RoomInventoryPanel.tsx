import { Fragment, useMemo, useState } from 'react'
import { z } from 'zod'
import dayjs from 'dayjs'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Alert,
  App,
  Button,
  DatePicker,
  Form,
  Input,
  Modal,
  Popover,
  Select,
  Space,
  Tag,
} from 'antd'
import {
  DownOutlined,
  ExclamationCircleOutlined,
  LeftOutlined,
  RightOutlined,
  StopOutlined,
} from '@ant-design/icons'
import { Controller, useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { errorMessage } from '@/shared/api/api-error'
import { addIsoDays, vnTodayIso } from '@/shared/lib/business-time'
import { applyApiFieldErrors } from '@/shared/lib/form-errors'
import '@/shared/styles/room-inventory-matrix.css'
import type { RoomBlock } from '../api/inventory-api'
import { useInventory } from '../hooks/use-inventory'
import {
  blockFormSchema,
  inventoryRangeSchema,
  releaseFormSchema,
} from '../model/inventory'
import {
  buildRoomTimelineSegments,
  disambiguateRoomTypes,
  formatDayMonth,
  formatFullViDate,
  formatViWeekday,
  isWeekendIso,
  resolveCalendarDates,
  type DailySummaryEntry,
} from '../model/room-calendar-matrix'

export function RoomInventoryPanel({
  hotelId,
  hotelStatus,
}: {
  hotelId: string
  hotelStatus: string
}) {
  const { message } = App.useApp()
  const isHotelActive = hotelStatus === 'ACTIVE'
  const todayIso = vnTodayIso()

  const [range, setRange] = useState(() => ({
    startDate: todayIso,
    endDate: addIsoDays(todayIso, 6),
  }))

  const { calendar, blocks, mutation } = useInventory(
    hotelId,
    range,
    isHotelActive,
  )

  const datesForm = useForm<z.infer<typeof inventoryRangeSchema>>({
    resolver: zodResolver(inventoryRangeSchema),
    defaultValues: range,
  })

  const blockForm = useForm<z.infer<typeof blockFormSchema>>({
    resolver: zodResolver(blockFormSchema),
  })

  const releaseForm = useForm<z.infer<typeof releaseFormSchema>>({
    resolver: zodResolver(releaseFormSchema),
    defaultValues: { reason: '' },
  })

  const [blockOpen, setBlockOpen] = useState(false)
  const [editing, setEditing] = useState<RoomBlock | null>(null)
  const [releasing, setReleasing] = useState<RoomBlock | null>(null)
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>('all')
  const [collapsedTypes, setCollapsedTypes] = useState<Record<string, boolean>>({})
  const [pendingRoomId, setPendingRoomId] = useState<string | null>(null)

  const roomTypes = useMemo(() => calendar.data?.roomTypes ?? [], [calendar.data?.roomTypes])

  const displayRoomTypeNames = useMemo(
    () => disambiguateRoomTypes(roomTypes),
    [roomTypes],
  )

  const visibleRoomTypes = useMemo(
    () =>
      roomTypes.filter(
        (type) => roomTypeFilter === 'all' || type.roomTypeId === roomTypeFilter,
      ),
    [roomTypeFilter, roomTypes],
  )

  const calendarDates = useMemo(
    () => resolveCalendarDates(visibleRoomTypes, range),
    [range, visibleRoomTypes],
  )

  const physicalRooms = useMemo(
    () =>
      roomTypes.flatMap((type) =>
        type.rooms.map((room) => ({
          ...room,
          typeName: displayRoomTypeNames.get(type.roomTypeId) ?? type.roomTypeName,
        })),
      ),
    [displayRoomTypeNames, roomTypes],
  )

  const blockList = useMemo(() => blocks.data ?? [], [blocks.data])
  const activeBlockCount = useMemo(
    () => blockList.filter((block) => block.status === 'ACTIVE').length,
    [blockList],
  )

  if (!isHotelActive) {
    return (
      <section className="rip-panel space-y-4">
        <div>
          <h2 className="rip-title">Tồn kho &amp; Lịch phòng</h2>
          <p className="rip-subtitle">
            Theo dõi buồng phòng trống, đơn đang gán và lịch bảo trì trên một lịch duy nhất.
          </p>
        </div>

        <Alert
          type="info"
          showIcon
          icon={<ExclamationCircleOutlined />}
          title="Chức năng Tồn kho & Chặn phòng chỉ khả dụng khi khách sạn Đang hoạt động"
          description={
            <div className="space-y-2.5 mt-1">
              <p className="text-xs text-[#354c47] m-0 leading-relaxed">
                Khách sạn hiện đang ở trạng thái <strong>Bản nháp</strong>. Lịch tồn kho và buồng phòng vật lý sẽ tự động kích hoạt sau khi cơ sở lưu trú được chuyển sang trạng thái <strong>Hoạt động (ACTIVE)</strong>.
              </p>
              <div>
                <Button
                  size="small"
                  type="primary"
                  className="!bg-[#0b5f53] hover:!bg-[#08473e] !rounded-lg text-xs"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      window.location.href = `/hotels/${hotelId}`
                    }
                  }}
                >
                  Kiểm tra tiến độ hoàn thiện cơ sở
                </Button>
              </div>
            </div>
          }
          className="!rounded-xl !p-4"
        />
      </section>
    )
  }

  const spanDays = Math.max(1, Math.min(90, dayjs(range.endDate).diff(dayjs(range.startDate), 'day') + 1))

  const applyRange = (startDate: string, endDate: string) => {
    const next = { startDate, endDate }
    setRange(next)
    datesForm.reset(next)
  }

  const shiftWindow = (direction: -1 | 1) => {
    const delta = direction * spanDays
    applyRange(addIsoDays(range.startDate, delta), addIsoDays(range.endDate, delta))
  }

  const setPresetDays = (days: 7 | 14) => {
    applyRange(range.startDate, addIsoDays(range.startDate, days - 1))
  }

  const snapToToday = () => {
    const targetSpan = spanDays === 14 ? 13 : 6
    applyRange(todayIso, addIsoDays(todayIso, targetSpan))
  }

  const openBlock = (options?: {
    block?: RoomBlock
    roomId?: string
    startDate?: string
    endDate?: string
  }) => {
    const block = options?.block
    setEditing(block ?? null)
    blockForm.reset(
      block
        ? {
            roomId: block.roomId,
            startDate: block.startDate,
            endDate: block.endDate,
            reason: block.reason,
          }
        : {
            roomId: options?.roomId ?? '',
            startDate: options?.startDate ?? range.startDate,
            endDate: options?.endDate ?? range.endDate,
            reason: '',
          },
    )
    setBlockOpen(true)
  }

  const handleToggleReadiness = async (roomId: string, roomNumber: string, current: 'READY' | 'DIRTY') => {
    if (mutation.isPending) return
    const nextReadiness = current === 'READY' ? 'DIRTY' : 'READY'
    setPendingRoomId(roomId)
    try {
      await mutation.mutateAsync({ kind: 'readiness', roomId, readiness: nextReadiness })
      void message.success(
        nextReadiness === 'READY'
          ? `Đã chuyển phòng ${roomNumber} sang Sẵn sàng.`
          : `Đã chuyển phòng ${roomNumber} sang Chưa dọn.`,
      )
    } catch (error) {
      void message.error(errorMessage(error))
    } finally {
      setPendingRoomId(null)
    }
  }

  const toggleGroup = (roomTypeId: string) => {
    setCollapsedTypes((prev) => ({ ...prev, [roomTypeId]: !prev[roomTypeId] }))
  }

  return (
    <section className="rip-panel">
      <div className="rip-header">
        <div>
          <h2 className="rip-title">Tồn kho &amp; Lịch phòng</h2>
          <p className="rip-subtitle">
            Theo dõi số phòng trống theo ngày, đổi trạng thái buồng 1 chạm và quản lý lịch chặn ngay trên từng phòng.
          </p>
        </div>

        <Button
          type="primary"
          icon={<StopOutlined />}
          onClick={() => openBlock()}
          disabled={!physicalRooms.length || mutation.isPending}
          className="!bg-[#0b5f53] hover:!bg-[#08473e] !border-[#0b5f53] !rounded-lg text-xs font-semibold disabled:!bg-[#f0f2f1] disabled:!text-[#8c9e99] disabled:!border-[#dce7e3]"
        >
          Chặn phòng mới
        </Button>
      </div>

      {/* Thanh điều hướng khoảng ngày, chế độ 7/14 ngày & lọc hạng phòng */}
      <form
        onSubmit={datesForm.handleSubmit((values) => {
          setRange(values)
          if (values.startDate === range.startDate && values.endDate === range.endDate) {
            void calendar.refetch()
            void blocks.refetch()
          }
        })}
        className="rip-controls"
      >
        <div className="rip-controls-group">
          <div className="rip-segmented" role="group" aria-label="Điều hướng khoảng ngày">
            <button
              type="button"
              className="rip-seg-btn"
              aria-label="Khoảng ngày trước"
              onClick={() => shiftWindow(-1)}
            >
              <LeftOutlined />
            </button>
            <button
              type="button"
              className="rip-seg-btn"
              onClick={snapToToday}
            >
              Hôm nay
            </button>
            <button
              type="button"
              className="rip-seg-btn"
              aria-label="Khoảng ngày sau"
              onClick={() => shiftWindow(1)}
            >
              <RightOutlined />
            </button>
          </div>

          <div className="rip-segmented" role="group" aria-label="Số ngày hiển thị">
            <button
              type="button"
              className={`rip-seg-btn${spanDays === 7 ? ' is-active' : ''}`}
              aria-pressed={spanDays === 7}
              onClick={() => setPresetDays(7)}
            >
              7 ngày
            </button>
            <button
              type="button"
              className={`rip-seg-btn${spanDays === 14 ? ' is-active' : ''}`}
              aria-pressed={spanDays === 14}
              onClick={() => setPresetDays(14)}
            >
              14 ngày
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Controller
              name="startDate"
              control={datesForm.control}
              render={({ field }) => (
                <DatePicker
                  value={field.value ? dayjs(field.value) : null}
                  onBlur={field.onBlur}
                  onChange={(date) => field.onChange(date?.format('YYYY-MM-DD') ?? '')}
                  format="DD/MM/YYYY"
                  allowClear={false}
                  aria-label="Từ ngày tồn kho"
                  className="w-32"
                />
              )}
            />
            <span className="text-[#52625d] text-xs font-semibold">→</span>
            <Controller
              name="endDate"
              control={datesForm.control}
              render={({ field }) => (
                <DatePicker
                  value={field.value ? dayjs(field.value) : null}
                  onBlur={field.onBlur}
                  onChange={(date) => field.onChange(date?.format('YYYY-MM-DD') ?? '')}
                  format="DD/MM/YYYY"
                  allowClear={false}
                  aria-label="Đến ngày tồn kho"
                  className="w-32"
                />
              )}
            />
            <Button
              htmlType="submit"
              loading={calendar.isFetching || blocks.isFetching}
              className="!rounded-lg text-xs font-medium"
            >
              Tra cứu
            </Button>
          </div>
        </div>

        {roomTypes.length > 1 && (
          <div className="min-w-[200px]">
            <Select
              aria-label="Lọc hạng phòng tồn kho"
              value={roomTypeFilter}
              onChange={setRoomTypeFilter}
              style={{ width: '100%' }}
              options={[
                { value: 'all', label: 'Tất cả hạng phòng' },
                ...roomTypes.map((type) => ({
                  value: type.roomTypeId,
                  label: displayRoomTypeNames.get(type.roomTypeId) ?? type.roomTypeName,
                })),
              ]}
            />
          </div>
        )}

        {Object.entries(datesForm.formState.errors).map(([field, error]) => (
          <p role="alert" key={field} className="text-xs text-[#b42318] m-0 w-full">
            {error?.message}
          </p>
        ))}
      </form>

      {/* Chú giải trạng thái & tổng số lịch chặn */}
      <div className="rip-legend-bar">
        <div className="rip-legend-items" aria-label="Chú giải trạng thái lịch phòng">
          <span className="rip-legend-item">
            <span className="rip-swatch rip-swatch--checked-in" aria-hidden="true" />
            <span>Đang ở</span>
          </span>
          <span className="rip-legend-item">
            <span className="rip-swatch rip-swatch--assigned" aria-hidden="true" />
            <span>Đã gán phòng</span>
          </span>
          <span className="rip-legend-item">
            <span className="rip-swatch rip-swatch--block" aria-hidden="true" />
            <span>Đang chặn bảo trì</span>
          </span>
          <span className="rip-legend-item">
            <span className="rip-swatch rip-swatch--empty" aria-hidden="true" />
            <span>Trống (bấm ô để chặn nhanh)</span>
          </span>
        </div>

        <span className={`rip-block-counter${activeBlockCount > 0 ? ' has-active' : ''}`}>
          Đang chặn: {activeBlockCount}
        </span>
      </div>

      {mutation.isError && (
        <Alert
          type="error"
          title="Không thể lưu thay đổi"
          description={errorMessage(mutation.error)}
          showIcon
          className="!rounded-xl mt-3"
        />
      )}

      {/* Lưới lịch phòng hợp nhất (Tape Chart) */}
      <div className="rip-matrix-wrap">
        {calendar.isPending ? (
          <div className="rip-skeleton" role="status" aria-label="Đang tải lịch phòng">
            <div className="rip-skeleton-bar" />
            <div className="rip-skeleton-bar" />
            <div className="rip-skeleton-bar" />
            <div className="rip-skeleton-bar" />
          </div>
        ) : calendar.isError ? (
          <div className="p-4">
            <Alert
              type="error"
              showIcon
              title="Chưa thể tải dữ liệu lịch tồn kho phòng"
              description={
                <div className="space-y-2 text-xs">
                  <p className="m-0">{errorMessage(calendar.error)}</p>
                  <Button size="small" onClick={() => void calendar.refetch()} className="text-xs">
                    Thử lại
                  </Button>
                </div>
              }
              className="!rounded-xl"
            />
          </div>
        ) : visibleRoomTypes.length === 0 ? (
          <p className="p-6 m-0 text-sm text-[#52625d] text-center">
            Khách sạn chưa có hạng phòng hoặc phòng vật lý nào để hiển thị trên lịch.
          </p>
        ) : (
          <div className="rip-matrix-scroll">
            <table className="rip-matrix" aria-label="Lịch tồn kho và buồng phòng theo ngày">
              <thead className="rip-thead">
                <tr>
                  <th scope="col" className="rip-col-room">Hạng phòng / Phòng</th>
                  <th scope="col" className="rip-col-status">Buồng phòng</th>
                  {calendarDates.map((date) => {
                    const weekend = isWeekendIso(date)
                    const isToday = date === todayIso
                    return (
                      <th
                        key={date}
                        scope="col"
                        title={formatFullViDate(date)}
                        className={`rip-col-day${weekend ? ' is-weekend' : ''}${isToday ? ' is-today' : ''}`}
                      >
                        <div className="rip-day-head">
                          <span className="rip-day-wk">{formatViWeekday(date)}</span>
                          <span className="rip-day-num">{formatDayMonth(date)}</span>
                        </div>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {visibleRoomTypes.map((type) => {
                  const typeName = displayRoomTypeNames.get(type.roomTypeId) ?? type.roomTypeName
                  const isCollapsed = Boolean(collapsedTypes[type.roomTypeId])
                  const summaryByDate = new Map<string, DailySummaryEntry>(
                    (type.dailySummaries ?? []).map((entry) => [entry.date, entry]),
                  )
                  const sortedRooms = [...type.rooms].sort((a, b) =>
                    a.roomNumber.localeCompare(b.roomNumber, 'vi', { numeric: true }),
                  )

                  return (
                    <Fragment key={type.roomTypeId}>
                      <tr className="rip-group-row">
                        <td className="rip-col-room">
                          <button
                            type="button"
                            className="rip-group-toggle"
                            aria-expanded={!isCollapsed}
                            onClick={() => toggleGroup(type.roomTypeId)}
                          >
                            <span
                              aria-hidden="true"
                              className={`inline-flex transition-transform duration-150 ${isCollapsed ? '-rotate-90' : ''}`}
                            >
                              <DownOutlined style={{ fontSize: 11 }} />
                            </span>
                            <span className="rip-group-name" title={typeName}>
                              {typeName}
                            </span>
                          </button>
                        </td>
                        <td className="rip-col-status rip-group-count">
                          {sortedRooms.length} phòng
                        </td>
                        {calendarDates.map((date) => {
                          const summary = summaryByDate.get(date)
                          if (!summary) {
                            return <td key={date} className="rip-summary-cell">—</td>
                          }
                          const ratioClass =
                            summary.availableRooms === 0
                              ? 'is-zero'
                              : summary.availableRooms === 1
                                ? 'is-low'
                                : 'is-ok'
                          const notes: string[] = []
                          if (summary.reservedRooms > 0) notes.push(`${summary.reservedRooms} đặt`)
                          if (summary.blockedRooms > 0) notes.push(`${summary.blockedRooms} chặn`)

                          return (
                            <td
                              key={date}
                              className="rip-summary-cell"
                              title={`Ngày ${formatFullViDate(date)}: Còn trống ${summary.availableRooms}/${summary.operationalRooms} · Đang đặt ${summary.reservedRooms} · Bị chặn ${summary.blockedRooms}`}
                            >
                              <span className={`rip-avail-ratio ${ratioClass}`}>
                                {summary.availableRooms}
                                <span className="rip-avail-total">/{summary.operationalRooms}</span>
                              </span>
                              {notes.length > 0 && (
                                <span className="rip-summary-sub">{notes.join(' · ')}</span>
                              )}
                            </td>
                          )
                        })}
                      </tr>

                      {!isCollapsed &&
                        sortedRooms.map((room) => {
                          const segments = buildRoomTimelineSegments(room, calendarDates)
                          const isRoomUpdating = pendingRoomId === room.roomId
                          return (
                            <tr key={room.roomId} className="rip-room-row">
                              <td className="rip-col-room">
                                <div className="rip-room-meta">
                                  <span className="rip-room-num">Phòng {room.roomNumber}</span>
                                  <span className="rip-room-floor">
                                    {room.floor ? `Tầng ${room.floor}` : '—'}
                                  </span>
                                </div>
                              </td>

                              <td className="rip-col-status rip-status-cell">
                                <button
                                  type="button"
                                  disabled={mutation.isPending}
                                  aria-label={`Đổi trạng thái phòng ${room.roomNumber}, hiện tại ${room.readiness === 'READY' ? 'Sẵn sàng' : 'Chưa dọn'}`}
                                  className={`rip-readiness-btn ${
                                    room.readiness === 'READY'
                                      ? 'rip-readiness-btn--ready'
                                      : 'rip-readiness-btn--dirty'
                                  }`}
                                  onClick={() =>
                                    void handleToggleReadiness(
                                      room.roomId,
                                      room.roomNumber,
                                      room.readiness,
                                    )
                                  }
                                >
                                  <span className="rip-readiness-dot" aria-hidden="true" />
                                  <span>
                                    {isRoomUpdating
                                      ? 'Đang lưu...'
                                      : room.readiness === 'READY'
                                        ? 'Sẵn sàng'
                                        : 'Chưa dọn'}
                                  </span>
                                </button>
                              </td>

                              {segments.map((segment, segIndex) => {
                                const firstDate =
                                  segment.kind === 'empty' || segment.kind === 'inactive'
                                    ? segment.date
                                    : segment.startDate
                                const cellClass = `rip-timeline-td${isWeekendIso(firstDate) ? ' is-weekend' : ''}${firstDate === todayIso ? ' is-today' : ''}`

                                if (segment.kind === 'assignment') {
                                  const isCheckedIn = segment.assignment.status === 'CHECKED_IN'
                                  return (
                                    <td
                                      key={`${room.roomId}-assign-${segment.assignment.id}-${segIndex}`}
                                      colSpan={segment.span}
                                      className={cellClass}
                                    >
                                      <Popover
                                        trigger="click"
                                        content={
                                          <div className="rip-popover-body">
                                            <div>
                                              <strong>
                                                Phòng {room.roomNumber} ·{' '}
                                                {isCheckedIn ? 'Đang lưu trú' : 'Đã gán đơn'}
                                              </strong>
                                            </div>
                                            <div className="text-xs text-[#52625d]">
                                              Kỳ lưu trú: {formatFullViDate(segment.assignment.startDate)} →{' '}
                                              {formatFullViDate(segment.assignment.endDate)}
                                            </div>
                                            <div className="rip-popover-actions">
                                              <Link
                                                to="/bookings"
                                                className="text-xs font-semibold text-[#0b5f53] hover:underline"
                                              >
                                                Mở quản lý đặt phòng →
                                              </Link>
                                            </div>
                                          </div>
                                        }
                                      >
                                        <button
                                          type="button"
                                          className={`rip-bar ${isCheckedIn ? 'rip-bar--checked-in' : 'rip-bar--assignment'}`}
                                          title={`Phòng ${room.roomNumber}: ${formatFullViDate(segment.assignment.startDate)} → ${formatFullViDate(segment.assignment.endDate)}`}
                                        >
                                          <span className="rip-bar-label">
                                            {isCheckedIn ? 'Đang ở' : 'Đã gán phòng'}
                                          </span>
                                          {segment.span > 1 && (
                                            <span className="text-[11px] opacity-85 shrink-0">
                                              {segment.span} đêm
                                            </span>
                                          )}
                                        </button>
                                      </Popover>
                                    </td>
                                  )
                                }

                                if (segment.kind === 'block') {
                                  return (
                                    <td
                                      key={`${room.roomId}-block-${segment.block.id}-${segIndex}`}
                                      colSpan={segment.span}
                                      className={cellClass}
                                    >
                                      <Popover
                                        trigger="click"
                                        content={
                                          <div className="rip-popover-body">
                                            <div>
                                              <strong>Chặn bảo trì · Phòng {room.roomNumber}</strong>
                                            </div>
                                            <div className="text-xs text-[#52625d]">
                                              {formatFullViDate(segment.block.startDate)} –{' '}
                                              {formatFullViDate(segment.block.endDate)}
                                            </div>
                                            <div>{segment.block.reason}</div>
                                            <div className="rip-popover-actions">
                                              <Button
                                                size="small"
                                                disabled={mutation.isPending}
                                                onClick={() => openBlock({ block: segment.block })}
                                              >
                                                Sửa lịch
                                              </Button>
                                              <Button
                                                size="small"
                                                type="primary"
                                                className="!bg-[#0b5f53]"
                                                disabled={mutation.isPending}
                                                onClick={() => {
                                                  releaseForm.reset({ reason: '' })
                                                  setReleasing(segment.block)
                                                }}
                                              >
                                                Giải phóng
                                              </Button>
                                            </div>
                                          </div>
                                        }
                                      >
                                        <button
                                          type="button"
                                          className="rip-bar rip-bar--block"
                                          title={`Chặn phòng ${room.roomNumber}: ${segment.block.reason}`}
                                        >
                                          <span className="inline-flex items-center gap-1.5 min-w-0">
                                            <StopOutlined style={{ fontSize: 11, flexShrink: 0 }} aria-hidden="true" />
                                            <span className="rip-bar-label">{segment.block.reason}</span>
                                          </span>
                                        </button>
                                      </Popover>
                                    </td>
                                  )
                                }

                                if (segment.kind === 'inactive') {
                                  return (
                                    <td
                                      key={`${room.roomId}-inactive-${segment.date}`}
                                      className={cellClass}
                                    >
                                      <div
                                        className="rip-cell-inactive"
                                        title={`Phòng ${room.roomNumber} chưa vận hành ngày ${formatFullViDate(segment.date)}`}
                                      >
                                        —
                                      </div>
                                    </td>
                                  )
                                }

                                return (
                                  <td
                                    key={`${room.roomId}-empty-${segment.date}`}
                                    className={cellClass}
                                  >
                                    <button
                                      type="button"
                                      className="rip-cell-empty-btn"
                                      aria-label={`Chặn phòng ${room.roomNumber} ngày ${formatFullViDate(segment.date)}`}
                                      title={`Chặn phòng ${room.roomNumber} ngày ${formatFullViDate(segment.date)}`}
                                      disabled={mutation.isPending}
                                      onClick={() =>
                                        openBlock({
                                          roomId: room.roomId,
                                          startDate: segment.date,
                                          endDate: segment.date,
                                        })
                                      }
                                    >
                                      + Chặn
                                    </button>
                                  </td>
                                )
                              })}
                            </tr>
                          )
                        })}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Lịch sử chặn / giải phóng trong khoảng ngày (thu gọn mặc định) */}
      <details className="rip-blocks-disclosure">
        <summary className="rip-blocks-summary">
          <span>
            Lịch sử chặn / bảo trì phòng trong khoảng ngày ({activeBlockCount} đang chặn · {blockList.length} bản ghi)
          </span>
        </summary>
        <div className="rip-blocks-list">
          {blocks.isError ? (
            <Alert
              type="error"
              showIcon
              title="Chưa thể tải danh sách lịch chặn phòng"
              description={errorMessage(blocks.error)}
            />
          ) : blockList.length === 0 ? (
            <p className="m-0 text-xs text-[#52625d]">
              Không có lịch chặn nào trong khoảng {formatFullViDate(range.startDate)} –{' '}
              {formatFullViDate(range.endDate)}.
            </p>
          ) : (
            blockList.map((block) => {
              const roomNum =
                physicalRooms.find((r) => r.roomId === block.roomId)?.roomNumber ??
                block.roomId.slice(0, 8)
              return (
                <div key={block.id} className="rip-block-item">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="tabular-nums">Phòng {roomNum}</strong>
                      <span className="text-xs text-[#52625d] tabular-nums">
                        {formatFullViDate(block.startDate)} – {formatFullViDate(block.endDate)}
                      </span>
                      <Tag
                        color={block.status === 'ACTIVE' ? 'orange' : 'default'}
                        className="!rounded-md !m-0 text-xs"
                      >
                        {block.status === 'ACTIVE' ? 'Đang chặn' : 'Đã giải phóng'}
                      </Tag>
                    </div>
                    <div className="text-xs text-[#354c47]">{block.reason}</div>
                  </div>
                  {block.status === 'ACTIVE' && (
                    <Space>
                      <Button
                        size="small"
                        disabled={mutation.isPending}
                        onClick={() => openBlock({ block })}
                        className="text-xs"
                      >
                        Sửa
                      </Button>
                      <Button
                        size="small"
                        disabled={mutation.isPending}
                        onClick={() => {
                          releaseForm.reset({ reason: '' })
                          setReleasing(block)
                        }}
                        className="text-xs"
                      >
                        Giải phóng
                      </Button>
                    </Space>
                  )}
                </div>
              )
            })
          )}
        </div>
      </details>

      {/* Modal Tạo/Sửa lịch chặn */}
      <Modal
        title={editing ? 'Sửa lịch chặn phòng' : 'Tạo lịch chặn phòng mới'}
        open={blockOpen}
        onCancel={() => {
          if (!mutation.isPending) setBlockOpen(false)
        }}
        footer={null}
      >
        <Form
          layout="vertical"
          className="space-y-3 pt-2"
          onFinish={blockForm.handleSubmit(async (values) => {
            if (mutation.isPending) return
            try {
              const { roomId, ...payload } = values
              await mutation.mutateAsync(
                editing
                  ? { kind: 'update', blockId: editing.id, payload }
                  : { kind: 'create', payload: { ...payload, roomId } },
              )
              setBlockOpen(false)
              void message.success('Đã lưu lịch chặn phòng.')
            } catch (error) {
              applyApiFieldErrors(error, blockForm.setError)
              blockForm.setError('root', { message: errorMessage(error) })
            }
          })}
        >
          <Form.Item label="Phòng vật lý" required>
            <Controller
              name="roomId"
              control={blockForm.control}
              render={({ field }) => (
                <Select
                  {...field}
                  className="w-full"
                  aria-label="Phòng cần chặn"
                  disabled={Boolean(editing) || mutation.isPending}
                  options={physicalRooms.map((room) => ({
                    value: room.roomId,
                    label: `${room.roomNumber} — ${room.typeName}`,
                  }))}
                />
              )}
            />
          </Form.Item>

          <div className="grid grid-cols-2 gap-3">
            <Form.Item label="Từ đêm" required>
              <Controller
                name="startDate"
                control={blockForm.control}
                render={({ field }) => (
                  <DatePicker
                    value={field.value ? dayjs(field.value) : null}
                    onBlur={field.onBlur}
                    onChange={(date) => field.onChange(date?.format('YYYY-MM-DD') ?? '')}
                    format="DD/MM/YYYY"
                    aria-label="Từ đêm chặn phòng"
                    className="w-full"
                  />
                )}
              />
            </Form.Item>
            <Form.Item label="Đến hết đêm" required>
              <Controller
                name="endDate"
                control={blockForm.control}
                render={({ field }) => (
                  <DatePicker
                    value={field.value ? dayjs(field.value) : null}
                    onBlur={field.onBlur}
                    onChange={(date) => field.onChange(date?.format('YYYY-MM-DD') ?? '')}
                    format="DD/MM/YYYY"
                    aria-label="Đến hết đêm chặn phòng"
                    className="w-full"
                  />
                )}
              />
            </Form.Item>
          </div>

          <Form.Item label="Lý do chặn phòng" required>
            <Controller
              name="reason"
              control={blockForm.control}
              render={({ field }) => (
                <Input.TextArea
                  {...field}
                  value={field.value ?? ''}
                  maxLength={255}
                  placeholder="VD: Bảo trì điều hòa, sửa chữa đường ống..."
                  rows={3}
                />
              )}
            />
          </Form.Item>

          {Object.entries(blockForm.formState.errors).map(([field, error]) => (
            <p role="alert" key={field} className="text-xs text-[#b42318] m-0">
              {error?.message}
            </p>
          ))}

          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={() => setBlockOpen(false)}>Hủy</Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={mutation.isPending}
              className="!bg-[#0b5f53]"
            >
              Lưu lịch chặn
            </Button>
          </div>
        </Form>
      </Modal>

      {/* Modal Giải phóng lịch chặn */}
      <Modal
        title="Giải phóng lịch chặn phòng"
        open={Boolean(releasing)}
        onCancel={() => {
          if (!mutation.isPending) setReleasing(null)
        }}
        footer={null}
      >
        <Form
          layout="vertical"
          className="space-y-3 pt-2"
          onFinish={releaseForm.handleSubmit(async (values) => {
            if (!releasing || mutation.isPending) return
            try {
              await mutation.mutateAsync({
                kind: 'release',
                blockId: releasing.id,
                reason: values.reason,
              })
              setReleasing(null)
              void message.success('Đã giải phóng lịch chặn.')
            } catch (error) {
              releaseForm.setError('root', { message: errorMessage(error) })
            }
          })}
        >
          <Form.Item label="Lý do giải phóng" required>
            <Controller
              name="reason"
              control={releaseForm.control}
              render={({ field }) => (
                <Input.TextArea
                  {...field}
                  value={field.value ?? ''}
                  maxLength={255}
                  placeholder="VD: Đã hoàn tất bảo trì trước hạn..."
                  rows={3}
                />
              )}
            />
          </Form.Item>

          {releaseForm.formState.errors.reason && (
            <p role="alert" className="text-xs text-[#b42318] m-0">
              {releaseForm.formState.errors.reason.message}
            </p>
          )}
          {releaseForm.formState.errors.root && (
            <p role="alert" className="text-xs text-[#b42318] m-0">
              {releaseForm.formState.errors.root.message}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={() => setReleasing(null)}>Hủy</Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={mutation.isPending}
              className="!bg-[#0b5f53]"
            >
              Giải phóng lịch chặn
            </Button>
          </div>
        </Form>
      </Modal>
    </section>
  )
}
