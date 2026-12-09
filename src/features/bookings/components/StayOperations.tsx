import { useMemo, useState } from 'react'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Alert, App, Button, Form, Input, Popconfirm, Space } from 'antd'
import { errorMessage } from '@/shared/api/api-error'
import {
  assignBookingRooms,
  operateBooking,
  updateRoomReadiness,
  type BookingDetail,
  type BookingRoomCalendar,
  type CalendarPhysicalRoom,
  type StayOperation,
} from '../api/booking-api'
import { useBookingAction, useBookingRoomCalendar } from '../hooks/use-bookings'
import { formatBookingDate } from '../model/booking-display'
import { mapAssignRoomsError } from '../model/room-assignment'
import { RoomAssignmentModal } from './RoomAssignmentModal'

const operationSchema = z.object({ reason: z.string().trim().max(500), expectedArrivalAt: z.string() })

function getTodayVn(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function collectAssignedRoomsForBooking(booking: BookingDetail, calendar?: BookingRoomCalendar): CalendarPhysicalRoom[] {
  if (!calendar) return []
  const rooms: CalendarPhysicalRoom[] = []
  for (const roomType of calendar.roomTypes) {
    for (const room of roomType.rooms) {
      if (room.activeAssignments.some((assignment) => assignment.bookingId === booking.id)) {
        rooms.push(room)
      }
    }
  }
  return rooms.sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, 'vi', { numeric: true }))
}

function lookupRoomNumbers(roomIds: string[], calendar?: BookingRoomCalendar): string {
  if (!calendar) return ''
  const byId = new Map<string, string>()
  for (const rt of calendar.roomTypes) {
    for (const room of rt.rooms) {
      byId.set(room.roomId, room.roomNumber)
    }
  }
  return roomIds.map((id) => byId.get(id) ?? id).join(', ')
}

export function StayOperations({ booking, hotelId }: { booking: BookingDetail; hotelId: string }) {
  const { message } = App.useApp()
  const isConfirmed = booking.status === 'CONFIRMED'
  const isCheckedIn = booking.status === 'CHECKED_IN'

  const calendarQuery = useBookingRoomCalendar(
    hotelId,
    booking.id,
    booking.checkIn,
    booking.checkOut,
    isConfirmed || isCheckedIn,
  )

  const { control, handleSubmit, setError, formState: { errors } } = useForm({
    resolver: zodResolver(operationSchema),
    defaultValues: { reason: '', expectedArrivalAt: '' },
  })

  const opMutation = useBookingAction((value: { operation: StayOperation; reason?: string; expectedArrivalAt?: string }) =>
    operateBooking(
      hotelId,
      booking.id,
      value.operation,
      value.operation === 'late-arrival'
        ? { expectedArrivalAt: value.expectedArrivalAt, note: value.reason }
        : value.operation === 'no-show'
          ? { reason: value.reason }
          : undefined,
    ),
  )

  const assignedRooms = useMemo(
    () => collectAssignedRoomsForBooking(booking, calendarQuery.data),
    [booking, calendarQuery.data],
  )

  if (!isConfirmed && !isCheckedIn) {
    return null
  }

  function runOp(operation: StayOperation) {
    void handleSubmit((values) => {
      if (operation === 'late-arrival' && !Number.isFinite(Date.parse(values.expectedArrivalAt))) {
        setError('expectedArrivalAt', { message: 'Chọn thời gian khách dự kiến đến.' })
        return
      }
      opMutation.mutate(
        {
          operation,
          reason: values.reason || undefined,
          expectedArrivalAt: values.expectedArrivalAt ? new Date(values.expectedArrivalAt).toISOString() : undefined,
        },
        { onSuccess: () => { void message.success('Đã cập nhật vận hành đơn đặt phòng.') } },
      )
    })()
  }

  return (
    <section className="rounded-xl border border-[#dce7e3] bg-[#f8fbfa] p-4 space-y-3.5">
      {isConfirmed && (
        <ConfirmedStayWorkspace
          booking={booking}
          hotelId={hotelId}
          calendar={calendarQuery.data}
          isCalendarLoading={calendarQuery.isFetching}
          assignedRooms={assignedRooms}
          opMutation={opMutation}
          runOp={runOp}
          control={control}
          errors={errors}
        />
      )}

      {isCheckedIn && (
        <div className="space-y-3">
          <div className="space-y-1">
            <h3 className="m-0 text-base font-semibold text-[#12211d]">Vận hành lưu trú</h3>
            <p className="m-0 text-xs text-[#40564f]">
              {assignedRooms.length > 0
                ? `Phòng đang ở: ${assignedRooms.map((room) => room.roomNumber).join(', ')}. `
                : ''}
              Xác nhận trả phòng để chuyển buồng sang Cần dọn và chốt doanh thu hoàn tất.
            </p>
          </div>
          <Popconfirm title="Xác nhận khách trả phòng?" description="Trạng thái phòng sẽ chuyển sang cần dọn." onConfirm={() => runOp('check-out')}>
            <Button type="primary" loading={opMutation.isPending} className="!bg-[#0b5f53] hover:!bg-[#094d43] !border-[#0b5f53]">
              Trả phòng
            </Button>
          </Popconfirm>
          {opMutation.isError && <Alert type="error" showIcon title="Không thể cập nhật lưu trú" description={errorMessage(opMutation.error)} />}
        </div>
      )}
    </section>
  )
}

function ConfirmedStayWorkspace({
  booking,
  hotelId,
  calendar,
  isCalendarLoading,
  assignedRooms,
  opMutation,
  runOp,
  control: opControl,
  errors: opErrors,
}: {
  booking: BookingDetail
  hotelId: string
  calendar?: BookingRoomCalendar
  isCalendarLoading: boolean
  assignedRooms: CalendarPhysicalRoom[]
  opMutation: ReturnType<typeof useBookingAction<{ operation: StayOperation; reason?: string; expectedArrivalAt?: string }, unknown>>
  runOp: (operation: StayOperation) => void
  control: ReturnType<typeof useForm<z.infer<typeof operationSchema>>>['control']
  errors: ReturnType<typeof useForm<z.infer<typeof operationSchema>>>['formState']['errors']
}) {
  const { message } = App.useApp()
  const [modalOpen, setModalOpen] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)

  const assignMutation = useBookingAction(
    (payload: { assignments: { bookingItemId: string; roomIds: string[] }[]; reason?: string }) =>
      assignBookingRooms(hotelId, booking.id, payload.assignments, payload.reason),
  )

  const readinessMutation = useBookingAction((roomId: string) => updateRoomReadiness(hotelId, roomId, 'READY'))

  const requiredRoomsCount = useMemo(
    () => booking.items.reduce((sum, item) => sum + item.quantity, 0),
    [booking.items],
  )
  const hasAnyAssigned = assignedRooms.length > 0
  const hasFullAssignedRooms = assignedRooms.length >= requiredRoomsCount && requiredRoomsCount > 0
  const dirtyAssignedRooms = useMemo(
    () => assignedRooms.filter((room) => room.readiness !== 'READY'),
    [assignedRooms],
  )

  const todayVn = getTodayVn()
  const isBeforeCheckInDate = todayVn < booking.checkIn
  const isPastCheckOutDate = todayVn >= booking.checkOut
  const canCheckInByDate = !isBeforeCheckInDate && !isPastCheckOutDate
  const canCheckInNow = canCheckInByDate && hasFullAssignedRooms && dirtyAssignedRooms.length === 0
  const isBusy = opMutation.isPending || assignMutation.isPending || readinessMutation.isPending

  function openRoomModal() {
    setModalError(null)
    setModalOpen(true)
  }

  function handleModalSubmit(assignments: { bookingItemId: string; roomIds: string[] }[], reason?: string) {
    setModalError(null)
    const previousNumbers = assignedRooms.map((room) => room.roomNumber).join(', ')
    const submittedIds = assignments.flatMap((item) => item.roomIds)

    assignMutation.mutate(
      { assignments, reason },
      {
        onSuccess: () => {
          const nextNumbers = lookupRoomNumbers(submittedIds, calendar)
          setModalOpen(false)
          if (hasAnyAssigned && previousNumbers && nextNumbers) {
            void message.success(`Đã đổi phòng ${previousNumbers} → ${nextNumbers}`)
          } else {
            void message.success(nextNumbers ? `Đã phân công phòng ${nextNumbers}.` : 'Đã lưu phân công phòng.')
          }
        },
        onError: (err) => {
          setModalError(mapAssignRoomsError(err))
        },
      },
    )
  }

  function handleMarkRoomReady(roomId: string) {
    const roomNumber = lookupRoomNumbers([roomId], calendar)
    readinessMutation.mutate(roomId, {
      onSuccess: () => {
        void message.success(
          roomNumber
            ? `Đã chuyển phòng ${roomNumber} sang Sẵn sàng (READY).`
            : 'Đã cập nhật trạng thái phòng sang Sẵn sàng.',
        )
      },
    })
  }

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-base font-semibold text-[#12211d]">Vận hành lưu trú</h3>
      </div>

      <div className="rounded-lg border border-[#dce7e3] bg-white px-3.5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="text-[13px] font-semibold text-[#52625d]">
            Phòng vật lý
          </div>
          {isCalendarLoading && !calendar ? (
            <div className="text-sm text-[#52625d]">Đang kiểm tra phân phòng...</div>
          ) : hasAnyAssigned ? (
            <div className="text-sm font-medium text-[#1e2d29]">
              {assignedRooms.map((room) => (
                <span key={room.roomId} className="inline-flex items-center gap-1.5 mr-3">
                  <strong className="tabular-nums">Phòng {room.roomNumber}</strong>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      room.readiness === 'READY'
                        ? 'bg-[#e6f3f0] text-[#0b5f53]'
                        : 'bg-[#fff4e5] text-[#7a4300]'
                    }`}
                  >
                    {room.readiness === 'READY' ? 'Sẵn sàng' : 'Chưa dọn'}
                  </span>
                </span>
              ))}
            </div>
          ) : (
            <div className="text-sm text-[#52625d]">Chưa phân phòng vật lý</div>
          )}
        </div>

        <Button
          type={hasAnyAssigned ? 'default' : 'primary'}
          disabled={isBusy}
          onClick={openRoomModal}
          className={
            hasAnyAssigned
              ? '!border-[#cfdad6] !text-[#1e2d29] font-semibold'
              : '!bg-[#0b5f53] hover:!bg-[#094d43] !border-[#0b5f53] font-semibold'
          }
        >
          {hasAnyAssigned ? 'Đổi phòng' : 'Phân công phòng'}
        </Button>
      </div>

      {dirtyAssignedRooms.length > 0 && (
        <div className="rounded-lg border border-[#f5d08a] bg-[#fff4e5] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#7a4300]">
            Phòng {dirtyAssignedRooms.map((r) => r.roomNumber).join(', ')} đang Chưa dọn (DIRTY) — chuyển sang Sẵn sàng để nhận phòng.
          </span>
          <Space wrap size="small">
            {dirtyAssignedRooms.map((room) => (
              <Button
                key={room.roomId}
                size="small"
                type="primary"
                loading={readinessMutation.isPending}
                onClick={() => handleMarkRoomReady(room.roomId)}
                className="!bg-[#0b5f53] hover:!bg-[#094d43] !border-[#0b5f53]"
              >
                Đánh dấu {room.roomNumber} Sẵn sàng
              </Button>
            ))}
          </Space>
          {readinessMutation.isError && <Alert type="error" showIcon title={errorMessage(readinessMutation.error)} />}
        </div>
      )}

      {!canCheckInByDate ? (
        <p className="m-0 text-xs font-medium text-[#7a4300]">
          {isBeforeCheckInDate
            ? `Chưa đến ngày nhận phòng (${formatBookingDate(booking.checkIn)}). Bạn vẫn có thể phân phòng trước.`
            : 'Đã qua ngày trả phòng của đơn đặt phòng.'}
        </p>
      ) : !hasFullAssignedRooms ? (
        <p className="m-0 text-xs text-[#52625d]">
          Phân công đủ phòng vật lý trước khi xác nhận khách nhận phòng.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {canCheckInNow ? (
          <Popconfirm title="Xác nhận khách nhận phòng?" onConfirm={() => runOp('check-in')}>
            <Button
              type="primary"
              loading={opMutation.isPending}
              disabled={isBusy}
              className="!bg-[#0b5f53] hover:!bg-[#094d43] !border-[#0b5f53] font-semibold"
            >
              Nhận phòng
            </Button>
          </Popconfirm>
        ) : (
          <Button disabled>Nhận phòng</Button>
        )}
      </div>

      {opMutation.isError && (
        <Alert type="error" showIcon title="Không thể cập nhật lưu trú" description={errorMessage(opMutation.error)} />
      )}

      <details className="border-t border-[#e2ebe8] pt-3">
        <summary className="cursor-pointer text-xs font-semibold text-[#40564f] hover:text-[#12211d] select-none">
          Khách đến muộn / Không đến (NO_SHOW)
        </summary>
        <div className="mt-3 space-y-3">
          <Form layout="vertical" disabled={isBusy}>
            <Form.Item label="Thời gian khách dự kiến đến muộn" htmlFor="late-arrival" validateStatus={opErrors.expectedArrivalAt ? 'error' : undefined} help={opErrors.expectedArrivalAt?.message} className="mb-2.5">
              <Controller name="expectedArrivalAt" control={opControl} render={({ field }) => <Input {...field} id="late-arrival" type="datetime-local" />} />
            </Form.Item>
            <Form.Item label="Lý do / ghi chú" htmlFor="stay-operation-note" validateStatus={opErrors.reason ? 'error' : undefined} help={opErrors.reason?.message} className="mb-3">
              <Controller name="reason" control={opControl} render={({ field }) => <Input.TextArea {...field} id="stay-operation-note" rows={2} maxLength={500} placeholder="Nhập ghi chú vận hành nếu có..." />} />
            </Form.Item>
            <Space wrap>
              <Button size="small" disabled={isBusy} onClick={() => runOp('late-arrival')}>
                Ghi nhận đến muộn
              </Button>
              <Popconfirm title="Đánh dấu khách không đến?" onConfirm={() => runOp('no-show')}>
                <Button size="small" danger disabled={isBusy}>
                  Khách không đến
                </Button>
              </Popconfirm>
            </Space>
          </Form>
        </div>
      </details>

      <RoomAssignmentModal
        open={modalOpen}
        booking={booking}
        calendar={calendar}
        isCalendarLoading={isCalendarLoading}
        isSaving={assignMutation.isPending}
        isUpdatingReadiness={readinessMutation.isPending}
        serverError={modalError}
        onClose={() => {
          setModalOpen(false)
          setModalError(null)
        }}
        onSubmit={handleModalSubmit}
        onMarkRoomReady={handleMarkRoomReady}
      />
    </div>
  )
}
