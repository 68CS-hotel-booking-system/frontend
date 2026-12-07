import '../vouchers.css'
import { useEffect, useRef, useState } from 'react'
import { Alert, Button, Modal, Pagination } from 'antd'
import {
  CheckCircleOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CopyOutlined,
  ExclamationCircleOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  StopOutlined,
  TagOutlined,
} from '@ant-design/icons'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ApiError, errorMessage } from '@/shared/api/api-error'
import { blockNonIntegerKeyDown, sanitizeInputEvent, sanitizeIntegerInput } from '@/shared/lib/numeric-input'
import { PageLoading } from '@/shared/ui/PageLoading'
import { voucherFormSchema, type Voucher, type VoucherValues } from '../api/voucher-api'
import { useVoucherActions, useVouchers } from '../hooks/use-vouchers'

const money = (value: number) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value)

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'short',
    timeStyle: 'short',
  })

type StatusFilter = 'ALL' | 'ACTIVE' | 'SCHEDULED' | 'PAUSED' | 'ENDED'

const STATUS_META: Record<
  Voucher['status'],
  { label: string; badgeClass: string; Icon: typeof CheckCircleOutlined }
> = {
  ACTIVE: {
    label: 'Đang áp dụng',
    badgeClass: 'bg-admin-success-soft text-admin-success border-admin-success-border',
    Icon: CheckCircleOutlined,
  },
  SCHEDULED: {
    label: 'Chưa bắt đầu',
    badgeClass: 'bg-admin-teal-tint text-admin-teal-dark border-admin-teal-border',
    Icon: ClockCircleOutlined,
  },
  PAUSED: {
    label: 'Tạm dừng',
    badgeClass: 'bg-admin-warning-soft text-admin-warning-ink border-admin-warning-border',
    Icon: PauseCircleOutlined,
  },
  EXPIRED: {
    label: 'Hết hạn',
    badgeClass: 'bg-admin-surface-soft text-admin-muted border-admin-border',
    Icon: StopOutlined,
  },
  EXHAUSTED: {
    label: 'Hết lượt',
    badgeClass: 'bg-admin-danger-soft text-admin-danger border-admin-danger-border',
    Icon: ExclamationCircleOutlined,
  },
}

const FILTER_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'ACTIVE', label: 'Đang áp dụng' },
  { key: 'SCHEDULED', label: 'Chưa bắt đầu' },
  { key: 'PAUSED', label: 'Tạm dừng' },
  { key: 'ENDED', label: 'Hết hạn / Hết lượt' },
]

export interface VoucherPanelProps {
  hotelId: string
  hotelName?: string
  createOpen?: boolean
  onCreateOpenChange?: (open: boolean) => void
}

export function VoucherPanel({
  hotelId,
  hotelName,
  createOpen: controlledOpen,
  onCreateOpenChange,
}: VoucherPanelProps) {
  const [page, setPage] = useState(0)
  const [internalOpen, setInternalOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [confirmTarget, setConfirmTarget] = useState<Voucher | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const copyTimerRef = useRef<number | null>(null)

  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = (nextOpen: boolean) => {
    if (onCreateOpenChange) {
      onCreateOpenChange(nextOpen)
    } else {
      setInternalOpen(nextOpen)
    }
  }

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const query = useVouchers(hotelId, page)
  const { toggle } = useVoucherActions(hotelId)
  const conflict = toggle.error instanceof ApiError && toggle.error.status === 409

  const items = query.data?.content ?? []
  const activeCount = items.filter((v) => v.status === 'ACTIVE').length
  const totalOccupiedUses = items.reduce((sum, v) => sum + v.occupiedUses, 0)
  const isSinglePage = (query.data?.totalPages ?? 1) <= 1

  const filteredItems = items.filter((v) => {
    if (statusFilter === 'ALL') return true
    if (statusFilter === 'ENDED') return v.status === 'EXPIRED' || v.status === 'EXHAUSTED'
    return v.status === statusFilter
  })

  const handleCopyCode = async (voucher: Voucher) => {
    try {
      await navigator.clipboard?.writeText(voucher.code)
      setCopiedId(voucher.id)
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 2000)
    } catch {
      // Clipboard unavailable in non-secure contexts; ignore silently.
    }
  }

  const handleConfirmToggle = async () => {
    if (!confirmTarget || toggle.isPending) return
    try {
      await toggle.mutateAsync(confirmTarget)
      setConfirmTarget(null)
    } catch {
      // Error surfaced inline inside confirmation modal & panel banner.
    }
  }

  return (
    <section className="voucher-panel flex flex-col gap-5" aria-label="Voucher của khách sạn">
      {/* KPI Summary Strip */}
      {query.data && (
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 m-0">
          <div className="console-card p-4">
            <dt className="text-xs font-medium text-admin-muted">Tổng mã giảm giá</dt>
            <dd className="m-0 mt-1.5 text-2xl font-bold tabular-nums text-admin-ink">
              {query.data.totalElements}
            </dd>
          </div>
          <div className="console-card p-4">
            <dt className="text-xs font-medium text-admin-muted">
              {isSinglePage ? 'Đang áp dụng' : 'Đang áp dụng (trang này)'}
            </dt>
            <dd className="m-0 mt-1.5 text-2xl font-bold tabular-nums text-admin-success">
              {activeCount}
            </dd>
          </div>
          <div className="console-card p-4">
            <dt className="text-xs font-medium text-admin-muted">
              {isSinglePage ? 'Tổng lượt đã giữ / dùng' : 'Lượt đã giữ / dùng (trang này)'}
            </dt>
            <dd className="m-0 mt-1.5 text-2xl font-bold tabular-nums text-admin-ink">
              {totalOccupiedUses}
            </dd>
          </div>
        </dl>
      )}

      {/* Main Voucher List Card */}
      <div className="console-card p-5 sm:p-6 flex flex-col gap-5">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-admin-border">
          <div className="min-w-0">
            <h2 className="voucher-section-title">Danh sách mã giảm giá</h2>
            <p className="text-xs text-admin-muted mt-1 mb-0 leading-relaxed">
              Mỗi đơn dùng một mã. Khách sạn chịu phần giảm trên tiền phòng.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {controlledOpen === undefined && (
              <Button
                type="primary"
                icon={<PlusOutlined aria-hidden="true" />}
                onClick={() => setOpen(true)}
                className="console-primary-btn"
              >
                Tạo voucher
              </Button>
            )}
            <Button
              aria-label="Làm mới"
              icon={<ReloadOutlined aria-hidden="true" />}
              loading={query.isFetching}
              onClick={() => {
                toggle.reset()
                void query.refetch()
              }}
              className="!min-h-[44px] !rounded-[10px]"
            >
              Làm mới
            </Button>
          </div>
        </div>

        {/* Status Filter Chips (when vouchers exist) */}
        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo trạng thái">
            {FILTER_OPTIONS.map((option) => (
              <button
                key={option.key}
                type="button"
                aria-pressed={statusFilter === option.key}
                onClick={() => setStatusFilter(option.key)}
                className="voucher-filter-chip"
              >
                {option.label}
              </button>
            ))}
          </div>
        )}

        {toggle.isError && !confirmTarget && (
          <Alert
            type="error"
            showIcon
            title="Chưa cập nhật được voucher"
            description={errorMessage(toggle.error)}
            action={
              conflict ? (
                <Button
                  size="small"
                  onClick={() => {
                    toggle.reset()
                    void query.refetch()
                  }}
                >
                  Tải phiên bản mới
                </Button>
              ) : undefined
            }
          />
        )}

        {query.isPending ? (
          <PageLoading />
        ) : query.isError ? (
          <Alert
            type="error"
            showIcon
            title="Chưa tải được voucher"
            description={errorMessage(query.error)}
            action={
              <Button size="small" onClick={() => void query.refetch()}>
                Thử lại
              </Button>
            }
          />
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-admin-border-strong bg-admin-surface-soft px-6 py-10 text-center flex flex-col items-center gap-3">
            <span className="w-12 h-12 rounded-2xl bg-admin-teal-tint border border-admin-teal-border text-admin-teal flex items-center justify-center text-xl">
              <TagOutlined aria-hidden="true" />
            </span>
            <h3 className="voucher-card-title">
              {page ? 'Không có voucher ở trang này' : 'Chưa có mã giảm giá'}
            </h3>
            <p className="text-xs text-admin-muted max-w-md m-0 leading-relaxed">
              {hotelName
                ? `Tạo mã ưu đãi đầu tiên cho "${hotelName}" và chia sẻ với khách để áp dụng khi đặt phòng.`
                : 'Tạo mã và chia sẻ với khách để áp dụng khi đặt phòng.'}
            </p>
            {!page && (
              <Button
                type="primary"
                icon={<PlusOutlined aria-hidden="true" />}
                onClick={() => setOpen(true)}
                className="console-primary-btn mt-1"
              >
                Tạo voucher đầu tiên
              </Button>
            )}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-xl border border-admin-border bg-admin-surface-soft px-6 py-8 text-center flex flex-col items-center gap-2.5">
            <p className="text-sm font-medium text-admin-ink m-0">
              Không có mã giảm giá nào khớp bộ lọc trạng thái đang chọn.
            </p>
            <Button size="small" onClick={() => setStatusFilter('ALL')} className="!min-h-[36px]">
              Xem tất cả mã
            </Button>
          </div>
        ) : (
          <ul className="voucher-list">
            {filteredItems.map((voucher) => {
              const meta = STATUS_META[voucher.status]
              const StatusIcon = meta.Icon
              const usagePct = Math.min(
                100,
                voucher.usageLimit > 0 ? Math.round((voucher.occupiedUses / voucher.usageLimit) * 100) : 0,
              )

              return (
                <li key={voucher.id} className="voucher-item-card flex flex-col gap-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex flex-col gap-2">
                      <h3 className="voucher-card-title break-words">{voucher.name}</h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="voucher-code-badge">{voucher.code}</code>
                        <button
                          type="button"
                          onClick={() => void handleCopyCode(voucher)}
                          className="voucher-copy-btn"
                          aria-label={`Sao chép mã ${voucher.code}`}
                        >
                          {copiedId === voucher.id ? (
                            <>
                              <CheckOutlined aria-hidden="true" className="text-admin-success" />
                              <span>Đã chép</span>
                            </>
                          ) : (
                            <>
                              <CopyOutlined aria-hidden="true" />
                              <span>Sao chép mã</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${meta.badgeClass}`}
                      >
                        <StatusIcon aria-hidden="true" />
                        <span>{meta.label}</span>
                      </span>

                      <Button
                        aria-label={voucher.enabled ? 'Tạm dừng' : 'Bật lại'}
                        icon={
                          voucher.enabled ? (
                            <PauseCircleOutlined aria-hidden="true" />
                          ) : (
                            <PlayCircleOutlined aria-hidden="true" />
                          )
                        }
                        loading={toggle.isPending && toggle.variables?.id === voucher.id}
                        disabled={toggle.isPending || conflict || voucher.status === 'EXPIRED'}
                        onClick={() => {
                          toggle.reset()
                          setConfirmTarget(voucher)
                        }}
                        className="!min-h-[44px] !rounded-[10px]"
                      >
                        {voucher.enabled ? 'Tạm dừng' : 'Bật lại'}
                      </Button>
                    </div>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 m-0 pt-3 border-t border-admin-border">
                    <div>
                      <dt className="text-xs text-admin-muted">Mức giảm</dt>
                      <dd className="m-0 mt-1 text-sm font-semibold text-admin-ink tabular-nums">
                        {voucher.discountType === 'PERCENT'
                          ? `${voucher.discountValue}%${voucher.maxDiscountAmount ? ` · tối đa ${money(voucher.maxDiscountAmount)}` : ''}`
                          : money(voucher.discountValue)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-admin-muted">Tiền phòng tối thiểu</dt>
                      <dd className="m-0 mt-1 text-sm font-semibold text-admin-ink tabular-nums">
                        {voucher.minOrderAmount > 0 ? money(voucher.minOrderAmount) : 'Không giới hạn'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-admin-muted">Thời gian áp dụng (GMT+7)</dt>
                      <dd className="m-0 mt-1 text-xs font-medium text-admin-ink-2 tabular-nums">
                        {formatDateTime(voucher.startsAt)} → {formatDateTime(voucher.endsAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-admin-muted">Lượt đã giữ / dùng</dt>
                      <dd className="m-0 mt-1 text-sm font-semibold text-admin-ink tabular-nums">
                        <span>
                          {voucher.occupiedUses} / {voucher.usageLimit}
                        </span>
                        <div
                          className="voucher-progress-track"
                          role="progressbar"
                          aria-valuenow={voucher.occupiedUses}
                          aria-valuemin={0}
                          aria-valuemax={voucher.usageLimit}
                          aria-label={`Đã dùng ${voucher.occupiedUses} trên ${voucher.usageLimit} lượt`}
                        >
                          <div className="voucher-progress-fill" style={{ width: `${usagePct}%` }} />
                        </div>
                      </dd>
                    </div>
                  </dl>
                </li>
              )
            })}
          </ul>
        )}

        {/* Collapsible Accounting & Hold Note */}
        <details className="pt-3 border-t border-admin-border">
          <summary className="cursor-pointer text-xs font-semibold text-admin-teal focus-visible:outline-2 focus-visible:outline-admin-teal focus-visible:outline-offset-4">
            Quy tắc giữ lượt &amp; hoàn lượt sử dụng
          </summary>
          <p className="text-xs text-admin-muted mt-2 mb-0 leading-relaxed max-w-[75ch]">
            Lượt đã giữ / dùng gồm đơn đang chờ thanh toán còn hạn và đơn đã thanh toán. Đơn chưa
            thanh toán bị hủy hoặc hết hạn sẽ trả lượt; đơn đã thanh toán bị hủy vẫn tính lượt dùng.
          </p>
        </details>

        {query.data && query.data.totalPages > 1 && (
          <div className="pt-2 border-t border-admin-border">
            <Pagination
              current={page + 1}
              total={query.data.totalElements}
              pageSize={10}
              showSizeChanger={false}
              onChange={(nextPage) => {
                toggle.reset()
                setStatusFilter('ALL')
                setPage(nextPage - 1)
              }}
            />
          </div>
        )}
      </div>

      {/* Modal 1: Create Voucher Modal */}
      <Modal
        className="voucher-modal"
        title={
          <div>
            <h2 className="voucher-section-title">Tạo mã giảm giá mới</h2>
            <p className="text-xs font-normal text-admin-muted mt-1 mb-0">
              {hotelName ? `Áp dụng cho cơ sở: ${hotelName} · ` : ''}
              Thông tin mã được giữ cố định sau khi tạo; bạn có thể tạm dừng bất cứ lúc nào.
            </p>
          </div>
        }
        open={open}
        centered
        footer={null}
        width={680}
        onCancel={() => {
          if (!creating) setOpen(false)
        }}
        closable={!creating}
        keyboard={!creating}
        mask={{ closable: false }}
        destroyOnHidden
      >
        {open && (
          <VoucherForm
            hotelId={hotelId}
            onBusy={setCreating}
            onCancel={() => {
              if (!creating) setOpen(false)
            }}
            onDone={() => {
              setOpen(false)
              setStatusFilter('ALL')
              setPage(0)
            }}
          />
        )}
      </Modal>

      {/* Modal 2: Toggle Pause / Enable Confirmation Modal */}
      <Modal
        className="voucher-modal"
        title={
          <h2 className="voucher-section-title">
            {confirmTarget?.enabled ? 'Xác nhận tạm dừng voucher' : 'Xác nhận bật lại voucher'}
          </h2>
        }
        open={Boolean(confirmTarget)}
        centered
        footer={null}
        width={480}
        onCancel={() => {
          if (!toggle.isPending) setConfirmTarget(null)
        }}
        closable={!toggle.isPending}
        keyboard={!toggle.isPending}
        mask={{ closable: false }}
        destroyOnHidden
      >
        {confirmTarget && (
          <div className="flex flex-col gap-4 pt-2">
            <div className="rounded-xl border border-admin-border bg-admin-surface-soft p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-admin-ink truncate">
                  {confirmTarget.name}
                </div>
                <code className="voucher-code-badge mt-1.5">{confirmTarget.code}</code>
              </div>
              <span className="text-xs font-medium text-admin-muted tabular-nums">
                {confirmTarget.occupiedUses} / {confirmTarget.usageLimit} lượt
              </span>
            </div>

            <p className="text-xs text-admin-muted m-0 leading-relaxed">
              {confirmTarget.enabled
                ? 'Khi tạm dừng, khách mới sẽ không thể áp dụng mã này ở bước đặt phòng. Các đơn đã thanh toán hoặc đang giữ lượt hợp lệ trước đó không bị ảnh hưởng.'
                : 'Mã sẽ được kích hoạt lại để khách áp dụng ngay nếu vẫn còn trong khoảng thời gian hiệu lực và chưa hết lượt sử dụng.'}
            </p>

            {toggle.isError && (
              <Alert
                type="error"
                showIcon
                title="Chưa cập nhật được voucher"
                description={errorMessage(toggle.error)}
                action={
                  conflict ? (
                    <Button
                      size="small"
                      onClick={() => {
                        toggle.reset()
                        setConfirmTarget(null)
                        void query.refetch()
                      }}
                    >
                      Tải phiên bản mới
                    </Button>
                  ) : undefined
                }
              />
            )}

            <div className="pt-3 border-t border-admin-border flex flex-wrap items-center justify-end gap-2.5">
              <Button
                disabled={toggle.isPending}
                onClick={() => setConfirmTarget(null)}
                className="!min-h-[44px] !rounded-[10px]"
              >
                Hủy
              </Button>
              <Button
                type={confirmTarget.enabled ? 'default' : 'primary'}
                danger={confirmTarget.enabled}
                loading={toggle.isPending}
                onClick={() => void handleConfirmToggle()}
                className="!min-h-[44px] !px-5 !rounded-[10px] !font-semibold"
              >
                {confirmTarget.enabled ? 'Xác nhận tạm dừng' : 'Xác nhận bật lại'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  )
}

interface VoucherFormProps {
  hotelId: string
  onDone: () => void
  onCancel: () => void
  onBusy: (value: boolean) => void
}

const VOUCHER_FIELD_MAP = [
  { name: 'code', id: 'voucher-code', label: 'Mã giảm giá' },
  { name: 'name', id: 'voucher-name', label: 'Tên chương trình' },
  { name: 'discountValue', id: 'voucher-discountValue', label: 'Mức giảm' },
  { name: 'maxDiscountAmount', id: 'voucher-cap', label: 'Giảm tối đa' },
  { name: 'minOrderAmount', id: 'voucher-minOrderAmount', label: 'Tiền phòng tối thiểu' },
  { name: 'usageLimit', id: 'voucher-usageLimit', label: 'Tổng lượt sử dụng' },
  { name: 'startsAt', id: 'voucher-startsAt', label: 'Thời gian bắt đầu' },
  { name: 'endsAt', id: 'voucher-endsAt', label: 'Thời gian kết thúc' },
] as const

function VoucherForm({ hotelId, onDone, onCancel, onBusy }: VoucherFormProps) {
  const { create } = useVoucherActions(hotelId)
  const errorSummaryRef = useRef<HTMLDivElement>(null)

  const {
    register,
    control,
    setValue,
    getValues,
    handleSubmit,
    formState: { errors },
  } = useForm<VoucherValues>({
    resolver: zodResolver(voucherFormSchema),
    shouldFocusError: false,
    defaultValues: {
      code: '',
      name: '',
      discountType: 'PERCENT',
      discountValue: 10,
      maxDiscountAmount: null,
      minOrderAmount: 0,
      startsAt: '',
      endsAt: '',
      usageLimit: 100,
    },
  })

  const [type, codeWatch, discountWatch, capWatch, minOrderWatch, usageWatch] = useWatch({
    control,
    name: ['discountType', 'code', 'discountValue', 'maxDiscountAmount', 'minOrderAmount', 'usageLimit'],
  })

  const focusErrorSummary = () => {
    requestAnimationFrame(() => {
      errorSummaryRef.current?.focus()
    })
  }

  const handleSelectDiscountType = (nextType: 'PERCENT' | 'FIXED') => {
    const currentValue = getValues('discountValue')
    setValue('discountType', nextType, { shouldDirty: true })
    if (nextType === 'FIXED') {
      setValue('maxDiscountAmount', null, { shouldDirty: true })
      if (!Number.isFinite(currentValue) || currentValue <= 99) {
        setValue('discountValue', 100000, { shouldDirty: true })
      }
    } else if (!Number.isFinite(currentValue) || currentValue > 99) {
      setValue('discountValue', 10, { shouldDirty: true })
    }
  }

  const errorItems = VOUCHER_FIELD_MAP.flatMap((field) => {
    const message = errors[field.name]?.message
    return message ? [{ ...field, message }] : []
  })

  const displayCode = codeWatch?.trim() ? codeWatch.trim().toUpperCase() : 'MÃ_ƯU_ĐÃI'
  const safeDiscount = Number.isFinite(discountWatch) && discountWatch > 0 ? discountWatch : 0
  const safeCap =
    type === 'PERCENT' && capWatch !== null && Number.isFinite(capWatch) && capWatch > 0
      ? capWatch
      : null
  const safeMinOrder =
    Number.isFinite(minOrderWatch) && minOrderWatch >= 0 ? minOrderWatch : 0
  const safeUsage = Number.isFinite(usageWatch) && usageWatch > 0 ? usageWatch : 0

  return (
    <form
      className="voucher-form flex flex-col gap-4 pt-2"
      noValidate
      onSubmit={(event) =>
        void handleSubmit(
          async (values) => {
            onBusy(true)
            try {
              await create.mutateAsync(values)
              onDone()
            } catch {
              // Retain the draft on API error.
            } finally {
              onBusy(false)
            }
          },
          () => focusErrorSummary(),
        )(event)
      }
    >
      <div className="voucher-modal-scroll flex flex-col gap-5">
        {errorItems.length > 0 && (
          <div
            ref={errorSummaryRef}
            role="alert"
            tabIndex={-1}
            aria-labelledby="voucher-error-summary-title"
            className="voucher-error-summary"
          >
            <div className="flex items-start gap-2.5">
              <ExclamationCircleOutlined
                className="mt-0.5 text-base shrink-0 text-admin-danger"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <h3 id="voucher-error-summary-title" className="voucher-alert-title">
                  Vui lòng kiểm tra lại thông tin voucher
                </h3>
                <ul className="mt-1.5 mb-0 pl-4 text-xs flex flex-col gap-1">
                  {errorItems.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        onClick={(event) => {
                          event.preventDefault()
                          document.getElementById(item.id)?.focus()
                        }}
                        className="font-semibold text-admin-danger underline hover:text-admin-danger-ink"
                      >
                        {item.label}: {item.message}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        <fieldset disabled={create.isPending} className="flex flex-col gap-5">
          {/* Discount Type Radio-Cards */}
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold text-admin-ink" id="voucher-type-group-label">
              Kiểu giảm giá
            </span>
            <Controller
              name="discountType"
              control={control}
              render={({ field }) => (
                <div
                  role="radiogroup"
                  aria-labelledby="voucher-type-group-label"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={field.value === 'PERCENT'}
                    onClick={() => handleSelectDiscountType('PERCENT')}
                    className={`voucher-type-card ${field.value === 'PERCENT' ? 'is-selected' : ''}`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                        field.value === 'PERCENT' ? 'border-admin-teal' : 'border-admin-border-strong'
                      }`}
                      aria-hidden="true"
                    >
                      {field.value === 'PERCENT' && (
                        <span className="w-2 h-2 rounded-full bg-admin-teal" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-admin-ink">
                        Theo phần trăm (%)
                      </div>
                      <div className="text-xs text-admin-muted mt-0.5 leading-snug">
                        Giảm theo tỷ lệ % tiền phòng, có thể đặt trần giảm tối đa.
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={field.value === 'FIXED'}
                    onClick={() => handleSelectDiscountType('FIXED')}
                    className={`voucher-type-card ${field.value === 'FIXED' ? 'is-selected' : ''}`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                        field.value === 'FIXED' ? 'border-admin-teal' : 'border-admin-border-strong'
                      }`}
                      aria-hidden="true"
                    >
                      {field.value === 'FIXED' && (
                        <span className="w-2 h-2 rounded-full bg-admin-teal" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-admin-ink">
                        Số tiền cố định (VND)
                      </div>
                      <div className="text-xs text-admin-muted mt-0.5 leading-snug">
                        Trừ trực tiếp một khoản tiền cố định vào giá phòng.
                      </div>
                    </div>
                  </button>
                </div>
              )}
            />
          </div>

          {/* Group 1: Program Info (2-col balanced) */}
          <div className="space-y-3 pt-1 border-t border-admin-border">
            <h3 className="voucher-form-section-title">1. Thông tin chương trình</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="voucher-code">
                  Mã giảm giá <span aria-hidden="true" className="text-admin-danger">*</span>
                  <span className="sr-only"> (bắt buộc)</span>
                </label>
                <input
                  id="voucher-code"
                  type="text"
                  maxLength={30}
                  placeholder="VD: HE2026"
                  className="voucher-code-input"
                  {...register('code')}
                  aria-invalid={Boolean(errors.code)}
                  aria-describedby={errors.code ? 'voucher-error-code' : 'voucher-code-hint'}
                />
                <p id="voucher-code-hint" className="text-[11.5px] text-admin-muted mt-1 mb-0">
                  3–30 ký tự chữ hoa, số, dấu - hoặc _.
                </p>
                {errors.code && (
                  <p role="alert" className="voucher-error" id="voucher-error-code">
                    {errors.code.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="voucher-name">
                  Tên chương trình <span aria-hidden="true" className="text-admin-danger">*</span>
                  <span className="sr-only"> (bắt buộc)</span>
                </label>
                <input
                  id="voucher-name"
                  type="text"
                  maxLength={100}
                  placeholder="VD: Ưu đãi đặt sớm mùa hè"
                  {...register('name')}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'voucher-error-name' : undefined}
                />
                {errors.name && (
                  <p role="alert" className="voucher-error" id="voucher-error-name">
                    {errors.name.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Group 2: Discount Rules (2x2 for PERCENT, 3-col for FIXED — zero orphan cells!) */}
          <div className="space-y-3 pt-1 border-t border-admin-border">
            <h3 className="voucher-form-section-title">2. Điều kiện ưu đãi</h3>
            <div
              className={`grid grid-cols-1 gap-4 ${
                type === 'PERCENT' ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
              }`}
            >
              <div>
                <label htmlFor="voucher-discountValue">
                  {type === 'PERCENT' ? 'Phần trăm giảm (%)' : 'Số tiền giảm (VND)'}{' '}
                  <span aria-hidden="true" className="text-admin-danger">*</span>
                  <span className="sr-only"> (bắt buộc)</span>
                </label>
                <input
                  id="voucher-discountValue"
                  type="text"
                  inputMode="numeric"
                  placeholder={type === 'PERCENT' ? '1–99' : '100000'}
                  onKeyDown={blockNonIntegerKeyDown}
                  onInput={(event) => sanitizeInputEvent(event, sanitizeIntegerInput)}
                  {...register('discountValue', {
                    setValueAs: (v) => {
                      const cleaned = sanitizeIntegerInput(String(v ?? ''))
                      return cleaned === '' ? NaN : Number(cleaned)
                    },
                  })}
                  aria-invalid={Boolean(errors.discountValue)}
                  aria-describedby={errors.discountValue ? 'voucher-error-discountValue' : undefined}
                />
                {errors.discountValue && (
                  <p role="alert" className="voucher-error" id="voucher-error-discountValue">
                    {errors.discountValue.message}
                  </p>
                )}
              </div>

              {type === 'PERCENT' && (
                <div>
                  <label htmlFor="voucher-cap">Giảm tối đa (VND, tùy chọn)</label>
                  <Controller
                    name="maxDiscountAmount"
                    control={control}
                    render={({ field }) => (
                      <input
                        id="voucher-cap"
                        ref={field.ref}
                        type="text"
                        inputMode="numeric"
                        placeholder="Bỏ trống nếu không giới hạn"
                        value={
                          field.value === null || field.value === undefined || Number.isNaN(field.value)
                            ? ''
                            : String(field.value)
                        }
                        onKeyDown={blockNonIntegerKeyDown}
                        onChange={(event) => {
                          const raw = sanitizeIntegerInput(event.target.value)
                          field.onChange(raw === '' ? null : Number(raw))
                        }}
                        onBlur={field.onBlur}
                        aria-invalid={Boolean(errors.maxDiscountAmount)}
                        aria-describedby={
                          errors.maxDiscountAmount ? 'voucher-error-maxDiscountAmount' : undefined
                        }
                      />
                    )}
                  />
                  {errors.maxDiscountAmount && (
                    <p role="alert" className="voucher-error" id="voucher-error-maxDiscountAmount">
                      {errors.maxDiscountAmount.message}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="voucher-minOrderAmount">
                  Tiền phòng tối thiểu (VND) <span aria-hidden="true" className="text-admin-danger">*</span>
                  <span className="sr-only"> (bắt buộc)</span>
                </label>
                <input
                  id="voucher-minOrderAmount"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  onKeyDown={blockNonIntegerKeyDown}
                  onInput={(event) => sanitizeInputEvent(event, sanitizeIntegerInput)}
                  {...register('minOrderAmount', {
                    setValueAs: (v) => {
                      const cleaned = sanitizeIntegerInput(String(v ?? ''))
                      return cleaned === '' ? NaN : Number(cleaned)
                    },
                  })}
                  aria-invalid={Boolean(errors.minOrderAmount)}
                  aria-describedby={errors.minOrderAmount ? 'voucher-error-minOrderAmount' : undefined}
                />
                {errors.minOrderAmount && (
                  <p role="alert" className="voucher-error" id="voucher-error-minOrderAmount">
                    {errors.minOrderAmount.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="voucher-usageLimit">
                  Tổng lượt sử dụng <span aria-hidden="true" className="text-admin-danger">*</span>
                  <span className="sr-only"> (bắt buộc)</span>
                </label>
                <input
                  id="voucher-usageLimit"
                  type="text"
                  inputMode="numeric"
                  placeholder="100"
                  onKeyDown={blockNonIntegerKeyDown}
                  onInput={(event) => sanitizeInputEvent(event, sanitizeIntegerInput)}
                  {...register('usageLimit', {
                    setValueAs: (v) => {
                      const cleaned = sanitizeIntegerInput(String(v ?? ''))
                      return cleaned === '' ? NaN : Number(cleaned)
                    },
                  })}
                  aria-invalid={Boolean(errors.usageLimit)}
                  aria-describedby={errors.usageLimit ? 'voucher-error-usageLimit' : undefined}
                />
                {errors.usageLimit && (
                  <p role="alert" className="voucher-error" id="voucher-error-usageLimit">
                    {errors.usageLimit.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Group 3: Schedule (2-col side-by-side) */}
          <div className="space-y-3 pt-1 border-t border-admin-border">
            <h3 className="voucher-form-section-title">3. Thời gian áp dụng (giờ Việt Nam · GMT+7)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="voucher-startsAt">
                  Bắt đầu <span aria-hidden="true" className="text-admin-danger">*</span>
                  <span className="sr-only"> (bắt buộc)</span>
                </label>
                <input
                  id="voucher-startsAt"
                  type="datetime-local"
                  {...register('startsAt')}
                  aria-invalid={Boolean(errors.startsAt)}
                  aria-describedby={errors.startsAt ? 'voucher-error-startsAt' : undefined}
                />
                {errors.startsAt && (
                  <p role="alert" className="voucher-error" id="voucher-error-startsAt">
                    {errors.startsAt.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="voucher-endsAt">
                  Kết thúc <span aria-hidden="true" className="text-admin-danger">*</span>
                  <span className="sr-only"> (bắt buộc)</span>
                </label>
                <input
                  id="voucher-endsAt"
                  type="datetime-local"
                  {...register('endsAt')}
                  aria-invalid={Boolean(errors.endsAt)}
                  aria-describedby={errors.endsAt ? 'voucher-error-endsAt' : undefined}
                />
                {errors.endsAt && (
                  <p role="alert" className="voucher-error" id="voucher-error-endsAt">
                    {errors.endsAt.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        </fieldset>

        {/* Live Rule Preview */}
        <div className="rounded-xl border border-admin-teal-border bg-admin-teal-tint p-3.5 text-xs space-y-1">
          <div className="font-semibold text-admin-teal-dark">
            Xem trước quy tắc mã <span className="font-mono">{displayCode}</span>
          </div>
          <p className="text-admin-ink-2 m-0 leading-relaxed tabular-nums">
            {type === 'PERCENT'
              ? `Giảm ${safeDiscount}% tiền phòng${safeCap ? ` (tối đa ${money(safeCap)})` : ''}`
              : `Giảm cố định ${money(safeDiscount)} trên tiền phòng`}
            {safeMinOrder > 0 ? ` cho đơn từ ${money(safeMinOrder)}` : ' không yêu cầu giá trị tối thiểu'}
            {safeUsage > 0 ? ` · tối đa ${safeUsage} lượt sử dụng.` : '.'}
          </p>
          <p className="text-[11px] text-admin-muted m-0">
            Giảm theo tiền phòng, làm tròn xuống đến đồng; không giảm hết tiền phòng. Thời hạn áp dụng là lúc khách tạo đơn.
          </p>
        </div>

        {create.isError && (
          <Alert type="error" showIcon title="Chưa tạo được voucher" description={errorMessage(create.error)} />
        )}
      </div>

      {/* Sticky Footer (always reachable on desktop & mobile) */}
      <div className="pt-3 border-t border-admin-border flex flex-wrap items-center justify-end gap-2.5">
        <Button
          htmlType="button"
          disabled={create.isPending}
          onClick={onCancel}
          className="!min-h-[44px] !px-4 !rounded-[10px]"
        >
          Hủy
        </Button>
        <Button
          type="primary"
          htmlType="submit"
          loading={create.isPending}
          className="console-primary-btn !min-h-[44px] !px-5 !rounded-[10px]"
        >
          Tạo mã giảm giá
        </Button>
      </div>
    </form>
  )
}
