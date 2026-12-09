import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import '@/shared/styles/room-assignment-modal.css'
import {
  localDate,
  type BookingDetail,
  type BookingRoomCalendar,
  type CalendarPhysicalRoom,
} from '../api/booking-api'
import { formatBookingDate } from '../model/booking-display'
import {
  buildItemPlans,
  QUICK_ROOM_CHANGE_REASONS,
  sameRoomSet,
} from '../model/room-assignment'

export interface RoomAssignmentModalProps {
  open: boolean
  booking: BookingDetail
  calendar?: BookingRoomCalendar
  isCalendarLoading?: boolean
  isSaving: boolean
  isUpdatingReadiness?: boolean
  serverError: string | null
  todayIso?: string
  onClose: () => void
  onSubmit: (assignments: { bookingItemId: string; roomIds: string[] }[], reason?: string) => void
  onMarkRoomReady?: (roomId: string) => void
}

function formatShortDayMonth(isoDate: string) {
  const parts = isoDate.split('-')
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : isoDate
}

function formatCheckInOutRange(checkIn: string, checkOut: string) {
  const inYear = checkIn.slice(0, 4)
  const outYear = checkOut.slice(0, 4)
  const left = inYear === outYear ? formatShortDayMonth(checkIn) : formatBookingDate(checkIn)
  return `${left} → ${formatBookingDate(checkOut)}`
}

function RoomReadinessTag(room: CalendarPhysicalRoom, isAssignedHere: boolean) {
  if (isAssignedHere) return `${room.roomNumber} · Đang gán`
  return room.readiness === 'READY' ? `${room.roomNumber} · Sẵn sàng` : `${room.roomNumber} · Chưa dọn`
}

export function RoomAssignmentModalContent({
  booking,
  calendar,
  isCalendarLoading = false,
  isSaving,
  isUpdatingReadiness = false,
  serverError,
  todayIso = localDate(),
  onClose,
  onSubmit,
  onMarkRoomReady,
}: Omit<RoomAssignmentModalProps, 'open'>) {
  const titleId = useId()
  const reasonErrorId = useId()
  const reasonHelperId = useId()

  const dialogRef = useRef<HTMLDivElement>(null)
  const firstSelectRef = useRef<HTMLSelectElement>(null)
  const reasonRef = useRef<HTMLTextAreaElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(
    typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null,
  )

  const itemPlans = useMemo(() => buildItemPlans(booking, calendar), [booking, calendar])
  const hasExistingAssignments = useMemo(
    () => itemPlans.some((plan) => plan.assignedRooms.length > 0),
    [itemPlans],
  )

  const [selections, setSelections] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {}
    for (const plan of itemPlans) {
      initial[plan.item.id] = plan.initialSelectedIds
    }
    return initial
  })
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string | null>(null)
  const [showCloseConfirm, setShowCloseConfirm] = useState(false)

  const hasSelectionChanged = useMemo(() => {
    if (!hasExistingAssignments) return true
    return itemPlans.some((plan) => {
      const assignedIds = plan.assignedRooms.map((r) => r.roomId)
      const currentIds = selections[plan.item.id] ?? []
      return !sameRoomSet(assignedIds, currentIds)
    })
  }, [hasExistingAssignments, itemPlans, selections])

  const allSlotsSelected = useMemo(
    () =>
      itemPlans.every((plan) => {
        const picked = selections[plan.item.id] ?? []
        const nonEmpty = picked.filter(Boolean)
        return nonEmpty.length === plan.item.quantity && new Set(nonEmpty).size === plan.item.quantity
      }),
    [itemPlans, selections],
  )

  const showReasonSection = hasExistingAssignments && hasSelectionChanged
  const isBeforeCheckIn = todayIso < booking.checkIn
  const guestName = booking.guest.fullName || booking.booker.fullName || 'Khách lưu trú'

  const restoreFocusAndClose = useCallback(() => {
    onClose()
    const prev = previousFocusRef.current
    if (prev && typeof prev.focus === 'function') {
      queueMicrotask(() => prev.focus())
    }
  }, [onClose])

  const requestClose = useCallback(() => {
    if (!isSaving && showReasonSection && reason.trim().length > 0) {
      setShowCloseConfirm(true)
      return
    }
    restoreFocusAndClose()
  }, [isSaving, reason, restoreFocusAndClose, showReasonSection])

  useEffect(() => {
    firstSelectRef.current?.focus()
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        requestClose()
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        ),
      )
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [requestClose])

  const handleSelectRoom = (itemId: string, slotIndex: number, roomId: string) => {
    setSelections((prev) => {
      const nextList = [...(prev[itemId] ?? [])]
      nextList[slotIndex] = roomId
      return { ...prev, [itemId]: nextList }
    })
    setReasonError(null)
    setShowCloseConfirm(false)
  }

  const handleReasonChange = (value: string) => {
    setReason(value)
    if (value.trim().length > 0) {
      setReasonError(null)
    }
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!allSlotsSelected || (hasExistingAssignments && !hasSelectionChanged)) return

    if (showReasonSection && reason.trim().length === 0) {
      setReasonError('Vui lòng nhập lý do đổi phòng')
      reasonRef.current?.focus()
      return
    }

    const payload = itemPlans.map((plan) => ({
      bookingItemId: plan.item.id,
      roomIds: (selections[plan.item.id] ?? []).filter(Boolean),
    }))
    onSubmit(payload, showReasonSection ? reason.trim() : undefined)
  }

  const canSubmit = allSlotsSelected && (!hasExistingAssignments || hasSelectionChanged) && !isSaving

  return (
    <div
      className="ram-scrim"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          requestClose()
        }
      }}
    >
      <div
        ref={dialogRef}
        className="ram-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="ram-header">
          <div className="ram-header-meta">
            <h2 id={titleId} className="ram-title">
              {hasExistingAssignments ? 'Đổi phòng vật lý' : 'Phân công phòng'}
            </h2>
            <p className="ram-subline">
              <strong>{booking.bookingCode}</strong> {guestName} · {formatCheckInOutRange(booking.checkIn, booking.checkOut)} ({booking.nights} đêm)
            </p>
            <div className="ram-badges">
              <span className="ram-badge">Đã xác nhận</span>
              <span className="ram-badge">Đã thu VNPay</span>
            </div>
          </div>

          <button
            type="button"
            className="ram-close-btn"
            aria-label="Đóng"
            disabled={isSaving}
            onClick={requestClose}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
          <div className="ram-body">
            {isCalendarLoading && !calendar ? (
              <p className="ram-empty-notice">Đang tải danh sách phòng khả dụng cho kỳ lưu trú...</p>
            ) : (
              itemPlans.map((plan, planIndex) => {
                const slotValues = selections[plan.item.id] ?? []
                const isSwapItem = plan.assignedRooms.length > 0
                const assignedIdSet = new Set(plan.assignedRooms.map((r) => r.roomId))

                return (
                  <div key={plan.item.id} className="ram-item-block">
                    <p className="ram-item-heading">
                      <strong>{plan.item.roomTypeName}</strong> · {plan.item.quantity} phòng
                    </p>

                    {plan.availableRooms.length === 0 ? (
                      <p className="ram-empty-notice">
                        Không còn phòng trống khả dụng cho hạng phòng này trong khoảng ngày lưu trú.
                      </p>
                    ) : (
                      <div className="ram-slot-list">
                        {Array.from({ length: plan.item.quantity }, (_, slotIndex) => {
                          const currentRoom = plan.assignedRooms[slotIndex]
                          const selectedId = slotValues[slotIndex] ?? ''
                          const selectedRoom = plan.availableRooms.find((r) => r.roomId === selectedId)
                          const selectId = `ram-select-${plan.item.id}-${slotIndex}`
                          const takenByOtherSlot = new Set(
                            slotValues.filter((id, idx) => Boolean(id) && idx !== slotIndex),
                          )
                          const slotNumberSuffix = plan.item.quantity > 1 ? ` (${slotIndex + 1})` : ''

                          return (
                            <div key={selectId} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <div className={`ram-slot-grid ${isSwapItem ? 'ram-slot-grid--swap' : 'ram-slot-grid--assign'}`}>
                                {isSwapItem && (
                                  <>
                                    <div className="ram-field">
                                      <span className="ram-label">Phòng hiện tại{slotNumberSuffix}</span>
                                      <div className="ram-readonly-box">
                                        <span className="ram-readonly-number">
                                          {currentRoom ? currentRoom.roomNumber : 'Chưa gán'}
                                        </span>
                                        {currentRoom && <span className="ram-readonly-tag">Đang gán</span>}
                                      </div>
                                    </div>

                                    <div className="ram-arrow" aria-hidden="true">
                                      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                        <path
                                          d="M3.5 9H14.5M14.5 9L10.5 5M14.5 9L10.5 13"
                                          stroke="currentColor"
                                          strokeWidth="1.6"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        />
                                      </svg>
                                    </div>
                                  </>
                                )}

                                <div className="ram-field">
                                  <label htmlFor={selectId} className="ram-label">
                                    {isSwapItem ? `Phòng mới${slotNumberSuffix}` : `Chọn phòng vật lý${slotNumberSuffix}`}
                                  </label>
                                  <div className="ram-select-wrap">
                                    <select
                                      ref={planIndex === 0 && slotIndex === 0 ? firstSelectRef : undefined}
                                      id={selectId}
                                      className="ram-select"
                                      value={selectedId}
                                      disabled={isSaving}
                                      onChange={(event) => handleSelectRoom(plan.item.id, slotIndex, event.target.value)}
                                    >
                                      {!selectedId && <option value="">Chọn phòng...</option>}
                                      {plan.availableRooms.map((room) => (
                                        <option
                                          key={room.roomId}
                                          value={room.roomId}
                                          disabled={takenByOtherSlot.has(room.roomId)}
                                        >
                                          {RoomReadinessTag(room, assignedIdSet.has(room.roomId))}
                                        </option>
                                      ))}
                                    </select>
                                    <span className="ram-select-chevron" aria-hidden="true">
                                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                        <path
                                          d="M4 6L8 10L12 6"
                                          stroke="currentColor"
                                          strokeWidth="1.6"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        />
                                      </svg>
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {selectedRoom && selectedRoom.readiness !== 'READY' && onMarkRoomReady && (
                                <div className="ram-callout">
                                  <div className="ram-callout-main">
                                    <span className="ram-callout-icon" aria-hidden="true">
                                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
                                        <path d="M8 5V8.5M8 11H8.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                      </svg>
                                    </span>
                                    <span>
                                      Phòng {selectedRoom.roomNumber} đang ở trạng thái Chưa dọn (DIRTY).
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    className="ram-inline-action"
                                    disabled={isSaving || isUpdatingReadiness}
                                    onClick={() => onMarkRoomReady(selectedRoom.roomId)}
                                  >
                                    {isUpdatingReadiness ? 'Đang cập nhật...' : 'Đánh dấu sẵn sàng'}
                                  </button>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })
            )}

            {isBeforeCheckIn && (
              <div className="ram-callout">
                <div className="ram-callout-main">
                  <span className="ram-callout-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
                      <path d="M8 5V8.5M8 11H8.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </span>
                  <span>
                    Chưa đến ngày nhận phòng ({formatBookingDate(booking.checkIn)}). Bạn vẫn có thể phân phòng trước.
                  </span>
                </div>
              </div>
            )}

            {showReasonSection && (
              <div className="ram-reason-section">
                <label htmlFor="ram-reason-input" className="ram-label">
                  Lý do đổi phòng<span className="ram-required" aria-hidden="true">*</span>
                </label>

                <div className="ram-chips" role="group" aria-label="Lý do đổi phòng gợi ý">
                  {QUICK_ROOM_CHANGE_REASONS.map((chip) => {
                    const isActive = reason.trim() === chip
                    return (
                      <button
                        key={chip}
                        type="button"
                        className={`ram-chip${isActive ? ' is-active' : ''}`}
                        disabled={isSaving}
                        onClick={() => handleReasonChange(chip)}
                      >
                        {chip}
                      </button>
                    )
                  })}
                </div>

                <textarea
                  ref={reasonRef}
                  id="ram-reason-input"
                  className={`ram-textarea${reasonError ? ' is-invalid' : ''}`}
                  placeholder="Ví dụ: điều hòa phòng 101 không hoạt động"
                  value={reason}
                  disabled={isSaving}
                  aria-required="true"
                  aria-invalid={Boolean(reasonError)}
                  aria-describedby={reasonError ? `${reasonErrorId} ${reasonHelperId}` : reasonHelperId}
                  onChange={(event) => handleReasonChange(event.target.value)}
                />

                {reasonError && (
                  <p id={reasonErrorId} className="ram-field-error" role="alert">
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
                      <path d="M8 5V8.5M8 11H8.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                    <span>{reasonError}</span>
                  </p>
                )}

                <p id={reasonHelperId} className="ram-helper">
                  Bắt buộc khi đổi phòng đã phân. Lý do được lưu vào lịch sử kiểm toán (BK-16).
                </p>
              </div>
            )}
          </div>

          {serverError && (
            <div className="ram-server-error" role="alert">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }}>
                <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
                <path d="M8 5V8.5M8 11H8.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span>{serverError}</span>
            </div>
          )}

          {showCloseConfirm && (
            <div className="ram-confirm-bar" role="alert">
              <span>Bạn đã nhập lý do nhưng chưa lưu. Đóng mà không lưu?</span>
              <div className="ram-confirm-actions">
                <button
                  type="button"
                  className="ram-btn ram-btn--secondary ram-btn--sm"
                  onClick={() => setShowCloseConfirm(false)}
                >
                  Tiếp tục sửa
                </button>
                <button
                  type="button"
                  className="ram-btn ram-btn--primary ram-btn--sm"
                  onClick={restoreFocusAndClose}
                >
                  Đóng không lưu
                </button>
              </div>
            </div>
          )}

          <div className="ram-footer">
            <button
              type="button"
              className="ram-btn ram-btn--secondary"
              onClick={requestClose}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="ram-btn ram-btn--primary"
              disabled={!canSubmit}
            >
              {isSaving && <span className="ram-spinner" aria-hidden="true" />}
              <span>{hasExistingAssignments ? 'Lưu đổi phòng' : 'Lưu phân công'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function RoomAssignmentModal(props: RoomAssignmentModalProps) {
  if (!props.open || typeof document === 'undefined') return null
  const modalKey = `${props.booking.id}-${props.calendar ? 'ready' : 'loading'}`
  return createPortal(<RoomAssignmentModalContent key={modalKey} {...props} />, document.body)
}
