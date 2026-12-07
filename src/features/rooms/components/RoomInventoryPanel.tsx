import { useState } from 'react'
import { z } from 'zod'
import dayjs from 'dayjs'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Alert,
  App,
  Button,
  Form,
  Input,
  DatePicker,
  Modal,
  Select,
  Space,
  Table,
  Tag,
} from 'antd'
import {
  CalendarOutlined,
  ExclamationCircleOutlined,
  StopOutlined,
} from '@ant-design/icons'
import { Controller, useForm } from 'react-hook-form'
import { PageLoading } from '@/shared/ui/PageLoading'
import { errorMessage } from '@/shared/api/api-error'
import { applyApiFieldErrors } from '@/shared/lib/form-errors'
import { useInventory } from '../hooks/use-inventory'
import {
  inventoryRangeSchema,
  blockFormSchema,
  releaseFormSchema,
} from '../model/inventory'
import type { RoomBlock } from '../api/inventory-api'

export function RoomInventoryPanel({
  hotelId,
  hotelStatus,
}: {
  hotelId: string
  hotelStatus: string
}) {
  const { message } = App.useApp()
  const isHotelActive = hotelStatus === 'ACTIVE'

  const [range, setRange] = useState({
    startDate: dayjs().format('YYYY-MM-DD'),
    endDate: dayjs().add(6, 'day').format('YYYY-MM-DD'),
  })

  const { calendar, blocks, mutation } = useInventory(
    hotelId,
    range,
    isHotelActive,
  )

  const dates = useForm<z.infer<typeof inventoryRangeSchema>>({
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

  // Nếu khách sạn chưa ACTIVE (ví dụ Bản nháp)
  if (!isHotelActive) {
    return (
      <section className="bg-white rounded-xl border border-[#dce7e3] p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[#13221f] m-0">
            Tồn kho &amp; Lịch phòng
          </h2>
          <p className="text-xs text-[#556b66] mt-1 mb-0">
            Theo dõi số lượng buồng phòng khả dụng theo ngày và quản lý lịch bảo trì, chặn phòng vật lý.
          </p>
        </div>

        <Alert
          type="info"
          showIcon
          icon={<ExclamationCircleOutlined />}
          message="Chức năng Tồn kho & Chặn phòng chỉ khả dụng khi khách sạn Đang hoạt động"
          description={
            <div className="space-y-2.5 mt-1">
              <p className="text-xs text-[#354c47] m-0 leading-relaxed">
                Khách sạn hiện đang ở trạng thái <strong>Bản nháp</strong>. Hệ thống quản lý tồn kho và buồng phòng vật lý theo lịch sẽ tự động được kích hoạt sau khi cơ sở lưu trú hoàn tất thông tin và được chuyển sang trạng thái <strong>Hoạt động (ACTIVE)</strong>.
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

  const roomTypes = calendar.data?.roomTypes ?? []
  const displayRoomTypeNames = new Map<string, string>()
  for (const type of roomTypes) {
    const duplicates = roomTypes.filter((other) => other.roomTypeName === type.roomTypeName)
    if (duplicates.length > 1) {
      const idx = duplicates.findIndex((other) => other.roomTypeId === type.roomTypeId) + 1
      displayRoomTypeNames.set(type.roomTypeId, `${type.roomTypeName} (Hạng #${idx})`)
    } else {
      displayRoomTypeNames.set(type.roomTypeId, type.roomTypeName)
    }
  }

  const rows = roomTypes
    .filter((type) => roomTypeFilter === 'all' || type.roomTypeId === roomTypeFilter)
    .flatMap((type) =>
      type.dailySummaries.map((summary) => ({
        ...summary,
        key: `${type.roomTypeId}:${summary.date}`,
        name: displayRoomTypeNames.get(type.roomTypeId) ?? type.roomTypeName,
      })),
    )

  const physical = roomTypes.flatMap((type) =>
    type.rooms.map((room) => ({
      ...room,
      typeName: displayRoomTypeNames.get(type.roomTypeId) ?? type.roomTypeName,
    })),
  )

  const openBlock = (block?: RoomBlock) => {
    setEditing(block ?? null)
    blockForm.reset(
      block
        ? {
            roomId: block.roomId,
            startDate: block.startDate,
            endDate: block.endDate,
            reason: block.reason,
          }
        : { roomId: '', ...range, reason: '' },
    )
    setBlockOpen(true)
  }

  return (
    <section className="bg-white rounded-xl border border-[#dce7e3] p-5 sm:p-6 space-y-6">
      {/* Header khu vực Tồn kho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e8efec]">
        <div>
          <h2 className="text-lg font-semibold text-[#13221f] m-0">
            Tồn kho &amp; Lịch phòng
          </h2>
          <p className="text-xs text-[#556b66] mt-1 mb-0">
            Số phòng khả dụng được cập nhật từ hệ thống lưu trú. Khoảng ngày bao gồm cả ngày kết thúc.
          </p>
        </div>

        <Button
          type="primary"
          icon={<StopOutlined />}
          onClick={() => openBlock()}
          disabled={!physical.length || mutation.isPending}
          className="!bg-[#0b5f53] hover:!bg-[#08473e] !border-[#0b5f53] !rounded-lg text-xs font-medium self-start sm:self-auto disabled:!bg-[#f0f2f1] disabled:!text-[#8c9e99] disabled:!border-[#dce7e3]"
        >
          Chặn phòng mới
        </Button>
      </div>

      {/* Toolbar lọc khoảng ngày & hạng phòng */}
      <form
        onSubmit={dates.handleSubmit((values) => {
          setRange(values)
          if (
            values.startDate === range.startDate &&
            values.endDate === range.endDate
          ) {
            void calendar.refetch()
            void blocks.refetch()
          }
        })}
        className="bg-[#f7faf9] p-4 rounded-xl border border-[#e8efec] flex flex-col lg:flex-row lg:items-end justify-between gap-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-end gap-3 flex-1 min-w-0">
          <div>
            <span className="block text-xs font-semibold text-[#182623] mb-1.5">
              Khoảng ngày tồn kho
            </span>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
              <Controller name="startDate" control={dates.control} render={({ field }) => <DatePicker value={field.value ? dayjs(field.value) : null} onBlur={field.onBlur} onChange={(date) => field.onChange(date?.format('YYYY-MM-DD') ?? '')} format="DD/MM/YYYY" allowClear={false} aria-label="Từ ngày tồn kho" className="w-full sm:w-36" />} />
              <span className="text-[#556b66] font-medium hidden sm:inline">→</span>
              <Controller name="endDate" control={dates.control} render={({ field }) => <DatePicker value={field.value ? dayjs(field.value) : null} onBlur={field.onBlur} onChange={(date) => field.onChange(date?.format('YYYY-MM-DD') ?? '')} format="DD/MM/YYYY" allowClear={false} aria-label="Đến ngày tồn kho" className="w-full sm:w-36" />} />
            </div>
          </div>

          {roomTypes.length > 1 && (
            <div className="min-w-0 sm:w-56">
              <span className="block text-xs font-semibold text-[#182623] mb-1.5">
                Hạng phòng
              </span>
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

          <Button
            htmlType="submit"
            loading={calendar.isFetching || blocks.isFetching}
            className="!rounded-lg text-xs font-medium w-full sm:w-auto"
          >
            Tra cứu tồn kho
          </Button>
        </div>

        {Object.entries(dates.formState.errors).map(([field, error]) => (
          <p role="alert" key={field} className="text-xs text-rose-600 m-0 w-full">
            {error?.message}
          </p>
        ))}
      </form>

      {mutation.isError && (
        <Alert
          type="error"
          title="Không thể lưu thay đổi"
          description={errorMessage(mutation.error)}
          showIcon
          className="!rounded-xl"
        />
      )}

      {/* 1. Bảng số lượng tồn phòng theo ngày */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#13221f] m-0 flex items-center gap-2">
          <CalendarOutlined className="text-[#0b5f53]" />
          <span>Biểu tổng hợp buồng phòng theo ngày</span>
        </h3>

        {calendar.isPending ? (
          <PageLoading />
        ) : calendar.isError ? (
          <Alert
            type="error"
            showIcon
            message="Chưa thể tải dữ liệu lịch tồn kho phòng"
            description={
              <div className="space-y-2 text-xs">
                <p className="m-0">{errorMessage(calendar.error)}</p>
                <div>
                  <Button
                    size="small"
                    onClick={() => void calendar.refetch()}
                    className="text-xs"
                  >
                    Thử lại
                  </Button>
                </div>
                {Boolean(
                  calendar.error &&
                    typeof calendar.error === 'object' &&
                    'traceId' in calendar.error,
                ) && (
                  <details className="text-[11px] text-gray-500 pt-1">
                    <summary className="cursor-pointer">Chi tiết kỹ thuật</summary>
                    <div className="mt-1 font-mono">
                      Mã tra cứu: {(calendar.error as { traceId?: string }).traceId}
                    </div>
                  </details>
                )}
              </div>
            }
            className="!rounded-xl"
          />
        ) : (
          <>
            <div className="hidden sm:block border border-[#dce7e3] rounded-xl overflow-hidden">
              <Table
                size="small"
                rowKey="key"
                dataSource={rows}
                scroll={{ x: 640 }}
                pagination={{ pageSize: 14, hideOnSinglePage: true }}
                locale={{
                  emptyText: 'Chưa có dữ liệu tồn kho trong khoảng ngày đã chọn.',
                }}
                columns={[
                  {
                    title: 'Hạng phòng',
                    dataIndex: 'name',
                    render: (name: string) => (
                      <span className="font-medium text-xs text-[#13221f]">{name}</span>
                    ),
                  },
                  {
                    title: 'Ngày',
                    dataIndex: 'date',
                    render: (val: string) => (
                      <span className="text-xs font-mono tabular-nums text-[#354c47]">
                        {dayjs(val).format('DD/MM/YYYY')}
                      </span>
                    ),
                  },
                  {
                    title: 'Đang phục vụ',
                    dataIndex: 'operationalRooms',
                    align: 'center',
                    render: (val: number) => <span className="text-xs tabular-nums text-[#13221f]">{val}</span>,
                  },
                  {
                    title: 'Bị chặn',
                    dataIndex: 'blockedRooms',
                    align: 'center',
                    render: (val: number) => (
                      <span className={`text-xs tabular-nums ${val > 0 ? 'text-amber-600 font-semibold' : 'text-[#556b66]'}`}>
                        {val}
                      </span>
                    ),
                  },
                  {
                    title: 'Đã giữ / Đặt',
                    dataIndex: 'reservedRooms',
                    align: 'center',
                    render: (val: number) => (
                      <span className={`text-xs tabular-nums ${val > 0 ? 'text-blue-600 font-semibold' : 'text-[#556b66]'}`}>
                        {val}
                      </span>
                    ),
                  },
                  {
                    title: 'Còn trống',
                    dataIndex: 'availableRooms',
                    align: 'center',
                    render: (val: number) => (
                      <Tag
                        color={val > 0 ? 'green' : 'default'}
                        className="!rounded-md !m-0 text-xs font-semibold tabular-nums"
                      >
                        {val}
                      </Tag>
                    ),
                  },
                ]}
              />
            </div>

            <div className="sm:hidden space-y-2.5">
              {rows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#dce7e3] bg-[#f7faf9] p-6 text-center text-xs text-[#556b66]">
                  Chưa có dữ liệu tồn kho trong khoảng ngày đã chọn.
                </div>
              ) : (
                rows.map((row) => (
                  <div
                    key={row.key}
                    className="rounded-xl border border-[#dce7e3] bg-white p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#13221f] truncate">{row.name}</span>
                      <span className="text-xs font-mono tabular-nums text-[#354c47] shrink-0">
                        {dayjs(row.date).format('DD/MM/YYYY')}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#e8efec] text-center">
                      <div>
                        <span className="block text-[11px] text-[#556b66]">Phục vụ</span>
                        <span className="text-xs font-semibold text-[#13221f] tabular-nums">{row.operationalRooms}</span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#556b66]">Bị chặn</span>
                        <span className={`text-xs font-semibold tabular-nums ${row.blockedRooms > 0 ? 'text-amber-600' : 'text-[#354c47]'}`}>
                          {row.blockedRooms}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#556b66]">Đã đặt</span>
                        <span className={`text-xs font-semibold tabular-nums ${row.reservedRooms > 0 ? 'text-blue-600' : 'text-[#354c47]'}`}>
                          {row.reservedRooms}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#556b66]">Còn trống</span>
                        <span className={`text-xs font-semibold tabular-nums ${row.availableRooms > 0 ? 'text-[#0b5f53]' : 'text-[#556b66]'}`}>
                          {row.availableRooms}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>

      {/* 2. Trạng thái phòng vật lý */}
      {calendar.isSuccess && physical.length > 0 && (
        <div className="space-y-3 pt-2">
          <h3 className="text-sm font-semibold text-[#13221f] m-0">
            Trạng thái phòng vật lý
          </h3>
          <div className="hidden sm:block border border-[#dce7e3] rounded-xl overflow-hidden">
            <Table
              size="small"
              rowKey="roomId"
              dataSource={physical}
              scroll={{ x: 550 }}
              pagination={{ pageSize: 10, hideOnSinglePage: true }}
              locale={{ emptyText: 'Chưa có phòng vật lý trong hạng đang bán.' }}
              columns={[
                {
                  title: 'Số phòng',
                  dataIndex: 'roomNumber',
                  render: (val: string) => (
                    <span className="font-semibold text-xs text-[#13221f] tabular-nums">{val}</span>
                  ),
                },
                {
                  title: 'Hạng phòng',
                  dataIndex: 'typeName',
                  render: (val: string) => <span className="text-xs text-[#354c47]">{val}</span>,
                },
                {
                  title: 'Tầng',
                  dataIndex: 'floor',
                  render: (val: string | null) => (
                    <span className="text-xs text-[#354c47] tabular-nums">{val ? `Tầng ${val}` : '—'}</span>
                  ),
                },
                {
                  title: 'Trạng thái phòng',
                  render: (_, room) => (
                    <Select
                      size="small"
                      aria-label={`Trạng thái phòng ${room.roomNumber}`}
                      value={room.readiness}
                      disabled={mutation.isPending}
                      className="w-36 text-xs"
                      options={[
                        { value: 'READY', label: 'Sẵn sàng' },
                        { value: 'DIRTY', label: 'Chưa sẵn sàng' },
                      ]}
                      onChange={async (readiness: 'READY' | 'DIRTY') => {
                        try {
                          await mutation.mutateAsync({
                            kind: 'readiness',
                            roomId: room.roomId,
                            readiness,
                          })
                          void message.success('Đã cập nhật trạng thái phòng.')
                        } catch {
                          /* Error is rendered above. */
                        }
                      }}
                    />
                  ),
                },
              ]}
            />
          </div>

          <div className="sm:hidden space-y-2.5">
            {physical.map((room) => (
              <div
                key={room.roomId}
                className="rounded-xl border border-[#dce7e3] bg-white p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#13221f] tabular-nums">
                    Phòng {room.roomNumber} {room.floor ? `· Tầng ${room.floor}` : ''}
                  </div>
                  <div className="text-xs text-[#354c47] truncate mt-0.5">{room.typeName}</div>
                </div>
                <Select
                  size="small"
                  aria-label={`Trạng thái phòng ${room.roomNumber}`}
                  value={room.readiness}
                  disabled={mutation.isPending}
                  className="w-32 shrink-0 text-xs"
                  options={[
                    { value: 'READY', label: 'Sẵn sàng' },
                    { value: 'DIRTY', label: 'Chưa sẵn sàng' },
                  ]}
                  onChange={async (readiness: 'READY' | 'DIRTY') => {
                    try {
                      await mutation.mutateAsync({
                        kind: 'readiness',
                        roomId: room.roomId,
                        readiness,
                      })
                      void message.success('Đã cập nhật trạng thái phòng.')
                    } catch {
                      /* Error is rendered above. */
                    }
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Lịch chặn phòng */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#13221f] m-0">
            Lịch chặn / bảo trì phòng
          </h3>
        </div>

        {blocks.isPending ? (
          <PageLoading />
        ) : blocks.isError ? (
          <Alert
            type="error"
            showIcon
            message="Chưa thể tải danh sách lịch chặn phòng"
            description={
              <div className="space-y-2 text-xs">
                <p className="m-0">{errorMessage(blocks.error)}</p>
                <div>
                  <Button
                    size="small"
                    onClick={() => void blocks.refetch()}
                    className="text-xs"
                  >
                    Thử lại
                  </Button>
                </div>
                {Boolean(
                  blocks.error &&
                    typeof blocks.error === 'object' &&
                    'traceId' in blocks.error,
                ) && (
                  <details className="text-[11px] text-gray-500 pt-1">
                    <summary className="cursor-pointer">Chi tiết kỹ thuật</summary>
                    <div className="mt-1 font-mono">
                      Mã tra cứu: {(blocks.error as { traceId?: string }).traceId}
                    </div>
                  </details>
                )}
              </div>
            }
            className="!rounded-xl"
          />
        ) : (
          <div className="border border-[#dce7e3] rounded-xl overflow-hidden">
            <Table
              size="small"
              rowKey="id"
              dataSource={blocks.data}
              scroll={{ x: 640 }}
              pagination={{ pageSize: 10, hideOnSinglePage: true }}
              locale={{ emptyText: 'Không có lịch chặn trong khoảng ngày đã chọn.' }}
              columns={[
                {
                  title: 'Phòng',
                  render: (_, block) => (
                    <span className="font-semibold text-xs text-[#13221f] tabular-nums">
                      {physical.find((room) => room.roomId === block.roomId)?.roomNumber ??
                        block.roomId.slice(0, 8)}
                    </span>
                  ),
                },
                {
                  title: 'Từ ngày',
                  dataIndex: 'startDate',
                  render: (val: string) => (
                    <span className="text-xs font-mono tabular-nums text-[#354c47]">
                      {dayjs(val).format('DD/MM/YYYY')}
                    </span>
                  ),
                },
                {
                  title: 'Đến ngày',
                  dataIndex: 'endDate',
                  render: (val: string) => (
                    <span className="text-xs font-mono tabular-nums text-[#354c47]">
                      {dayjs(val).format('DD/MM/YYYY')}
                    </span>
                  ),
                },
                {
                  title: 'Lý do',
                  dataIndex: 'reason',
                  render: (val: string) => <span className="text-xs text-[#13221f]">{val}</span>,
                },
                {
                  title: 'Trạng thái',
                  render: (_, block) => (
                    <Tag
                      color={block.status === 'ACTIVE' ? 'red' : 'default'}
                      className="!rounded-md !m-0 text-xs"
                    >
                      {block.status === 'ACTIVE' ? 'Đang chặn' : 'Đã giải phóng'}
                    </Tag>
                  ),
                },
                {
                  title: 'Thao tác',
                  render: (_, block) =>
                    block.status === 'ACTIVE' && (
                      <Space>
                        <Button
                          size="small"
                          disabled={mutation.isPending}
                          onClick={() => openBlock(block)}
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
                    ),
                },
              ]}
            />
          </div>
        )}
      </div>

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
                  options={physical.map((room) => ({
                    value: room.roomId,
                    label: `${room.roomNumber} — ${room.typeName}`,
                  }))}
                />
              )}
            />
          </Form.Item>

          <div className="grid grid-cols-2 gap-3">
            <Form.Item label="Từ đêm" required>
              <Controller name="startDate" control={blockForm.control} render={({ field }) => <DatePicker value={field.value ? dayjs(field.value) : null} onBlur={field.onBlur} onChange={(date) => field.onChange(date?.format('YYYY-MM-DD') ?? '')} format="DD/MM/YYYY" aria-label="Từ đêm chặn phòng" className="w-full" />} />
            </Form.Item>
            <Form.Item label="Đến hết đêm" required>
              <Controller name="endDate" control={blockForm.control} render={({ field }) => <DatePicker value={field.value ? dayjs(field.value) : null} onBlur={field.onBlur} onChange={(date) => field.onChange(date?.format('YYYY-MM-DD') ?? '')} format="DD/MM/YYYY" aria-label="Đến hết đêm chặn phòng" className="w-full" />} />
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
            <p role="alert" key={field} className="text-xs text-red-500 m-0">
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
            <p role="alert" className="text-xs text-red-500 m-0">
              {releaseForm.formState.errors.reason.message}
            </p>
          )}
          {releaseForm.formState.errors.root && (
            <p role="alert" className="text-xs text-red-500 m-0">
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
