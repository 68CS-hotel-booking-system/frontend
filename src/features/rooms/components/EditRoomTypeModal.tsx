import { useNavigate } from 'react-router'
import { useMemo, useState } from 'react'
import { Alert, App, Button, Form, Input, InputNumber, Modal, Switch, Tabs } from 'antd'
import { HotelAmenitiesManager, RoomTypeAmenitiesSummary } from '@/features/hotels'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { blockInvalidIntegerPaste, blockNonIntegerKeyDown, parseIntegerInputNumber } from '@/shared/lib/numeric-input'
import { buildRoomTypeEditPayload, type ManagementRoomType } from '../api/room-type-api'
import { useManagementRoomMutations } from '../hooks/use-management-room-mutations'

const editRoomTypeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Tên loại phòng không được để trống')
    .max(100, 'Tên loại phòng tối đa 100 ký tự'),
  description: z.string().trim().optional().or(z.literal('')),
  maxAdults: z
    .number({ message: 'Vui lòng nhập số người lớn' })
    .int('Phải là số nguyên')
    .min(1, 'Số người lớn tối thiểu là 1')
    .max(32767, 'Số người lớn vượt giới hạn cho phép'),
  maxChildren: z
    .number({ message: 'Vui lòng nhập số trẻ em' })
    .int('Phải là số nguyên')
    .min(0, 'Số trẻ em không được âm')
    .max(32767, 'Số trẻ em vượt giới hạn cho phép'),
  basePrice: z
    .number()
    .min(0, 'Giá cơ bản không được âm')
    .max(Number.MAX_SAFE_INTEGER, 'Giá quá lớn')
    .nullable()
    .optional(),
  active: z.boolean(),
})

type EditRoomTypeFormValues = z.infer<typeof editRoomTypeSchema>

interface EditRoomTypeModalProps {
  open: boolean
  roomType: ManagementRoomType | null
  hotelId: string
  onClose: () => void
  onSuccess?: () => void
  initialTab?: 'info' | 'amenities'
}

export function EditRoomTypeModal(props: EditRoomTypeModalProps) {
  return <EditRoomTypeEditor key={`${props.roomType?.id}:${props.open}:${props.initialTab ?? 'info'}`} {...props} />
}

function EditRoomTypeEditor({
  open,
  roomType,
  hotelId,
  onClose,
  onSuccess,
  initialTab = 'info',
}: EditRoomTypeModalProps) {
  const navigate = useNavigate()
  const { message, modal } = App.useApp()
  const [tab, setTab] = useState(initialTab)
  const { updateRoomType } = useManagementRoomMutations(hotelId)
  const [apiError, setApiError] = useState<string | null>(null)

  const defaultValues = useMemo<EditRoomTypeFormValues>(() => {
    return {
      name: roomType?.name ?? '',
      description: roomType?.description ?? '',
      maxAdults: roomType?.maxAdults ?? 2,
      maxChildren: roomType?.maxChildren ?? 0,
      basePrice: roomType?.basePrice !== undefined ? roomType.basePrice : null,
      active: roomType?.active ?? true,
    }
  }, [roomType])

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EditRoomTypeFormValues>({
    resolver: zodResolver(editRoomTypeSchema),
    values: defaultValues,
  })

  const watchedValues = useWatch({ control })
  const watchedAdults = watchedValues.maxAdults ?? roomType?.maxAdults ?? 2
  const watchedChildren = watchedValues.maxChildren ?? roomType?.maxChildren ?? 0
  const totalOccupancy = watchedAdults + watchedChildren

  // Kiểm tra có thay đổi nào so với dữ liệu gốc không
  const hasChanges = useMemo(() => {
    if (!roomType) return false
    const currentName = (watchedValues.name ?? '').trim()
    const currentDesc = (watchedValues.description ?? '').trim()
    const origName = roomType.name.trim()
    const origDesc = (roomType.description ?? '').trim()

    if (currentName !== origName) return true
    if (currentDesc !== origDesc) return true
    if (watchedValues.maxAdults !== roomType.maxAdults) return true
    if (watchedValues.maxChildren !== roomType.maxChildren) return true
    if (watchedValues.active !== roomType.active) return true

    if (roomType.basePrice !== undefined) {
      if (watchedValues.basePrice !== roomType.basePrice) return true
    } else {
      if (watchedValues.basePrice !== null && watchedValues.basePrice !== undefined) return true
    }

    return false
  }, [roomType, watchedValues])

  const isBusy = isSubmitting || updateRoomType.isPending

  const handleClose = () => {
    if (isBusy) return
    setApiError(null)
    onClose()
  }

  const onSubmit = async (values: EditRoomTypeFormValues) => {
    if (!roomType || !hasChanges) return
    setApiError(null)

    try {
      const payload = buildRoomTypeEditPayload(roomType, {
        name: values.name,
        description: values.description,
        maxAdults: values.maxAdults,
        maxChildren: values.maxChildren,
        basePrice: values.basePrice,
        active: values.active,
      })

      await updateRoomType.mutateAsync({
        roomTypeId: roomType.id,
        payload,
      })

      message.success(`Đã cập nhật loại phòng "${values.name}"!`)
      onSuccess?.()
      onClose()
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Cập nhật loại phòng thất bại.')
    }
  }

  return (
    <Modal
      title={
        <div>
          <h2 className="rooms-modal-heading">Chỉnh sửa loại phòng</h2>
          {roomType && (
            <div className="text-xs text-[#526760] font-normal mt-0.5">{roomType.name}</div>
          )}
        </div>
      }
      open={open}
      onCancel={handleClose}
      footer={null}
      destroyOnHidden
      width={720}
      centered
      className="hotel-rooms-modal edit-room-type-modal"
    >
      <div className="hotel-rooms-modal-scroll">
        {apiError && (
          <Alert
            type="error"
            showIcon
            closable
            onClose={() => setApiError(null)}
            title="Không thể lưu thay đổi"
            description={apiError}
            className="mb-4"
          />
        )}

        <Tabs
          activeKey={tab}
          onChange={(key) => setTab(key as 'info' | 'amenities')}
          items={[
            {
              key: 'info',
              label: 'Thông tin hạng phòng',
              children: (
                <Form id="edit-room-type-form" layout="vertical" onFinish={handleSubmit(onSubmit)} className="space-y-1">
                  {roomType && (
                    <div className="mb-4">
                      <RoomTypeAmenitiesSummary
                        compact
                        hotelId={hotelId}
                        roomTypeId={roomType.id}
                        onManage={(href) => {
                          const go = () => {
                            onClose()
                            navigate(href)
                          }
                          if (hasChanges) {
                            modal.confirm({
                              title: 'Chuyển sang quản lý tiện ích?',
                              content: 'Thay đổi thông tin hạng phòng chưa lưu sẽ bị bỏ.',
                              okText: 'Bỏ thay đổi và chuyển',
                              cancelText: 'Ở lại',
                              okButtonProps: { className: '!min-h-[44px] !rounded-xl font-semibold' },
                              cancelButtonProps: { className: '!min-h-[44px] !rounded-xl font-semibold' },
                              onOk: go,
                            })
                          } else {
                            go()
                          }
                        }}
                      />
                    </div>
                  )}

                  <Form.Item
                    label="Tên loại phòng"
                    htmlFor="edit-room-type-name"
                    required
                    validateStatus={errors.name ? 'error' : ''}
                    help={errors.name?.message}
                  >
                    <Controller
                      name="name"
                      control={control}
                      render={({ field }) => (
                        <Input
                          {...field}
                          id="edit-room-type-name"
                          size="large"
                          placeholder="VD: Phòng Deluxe Hướng Biển..."
                          maxLength={100}
                          disabled={isBusy}
                        />
                      )}
                    />
                  </Form.Item>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Form.Item
                      label="Số người lớn tối đa"
                      htmlFor="edit-room-type-adults"
                      required
                      validateStatus={errors.maxAdults ? 'error' : ''}
                      help={errors.maxAdults?.message}
                    >
                      <Controller
                        name="maxAdults"
                        control={control}
                        render={({ field }) => (
                          <InputNumber
                            id="edit-room-type-adults"
                            size="large"
                            inputMode="numeric"
                            precision={0}
                            min={1}
                            max={32767}
                            parser={parseIntegerInputNumber}
                            onKeyDown={blockNonIntegerKeyDown}
                            onPaste={blockInvalidIntegerPaste}
                            className="w-full"
                            value={field.value}
                            onChange={(val) => field.onChange(val ?? 1)}
                            disabled={isBusy}
                          />
                        )}
                      />
                    </Form.Item>

                    <Form.Item
                      label="Số trẻ em tối đa"
                      htmlFor="edit-room-type-children"
                      required
                      validateStatus={errors.maxChildren ? 'error' : ''}
                      help={errors.maxChildren?.message}
                    >
                      <Controller
                        name="maxChildren"
                        control={control}
                        render={({ field }) => (
                          <InputNumber
                            id="edit-room-type-children"
                            size="large"
                            inputMode="numeric"
                            precision={0}
                            min={0}
                            max={32767}
                            parser={parseIntegerInputNumber}
                            onKeyDown={blockNonIntegerKeyDown}
                            onPaste={blockInvalidIntegerPaste}
                            className="w-full"
                            value={field.value}
                            onChange={(val) => field.onChange(val ?? 0)}
                            disabled={isBusy}
                          />
                        )}
                      />
                    </Form.Item>
                  </div>

                  {/* Dòng tóm tắt sức chứa tự động */}
                  <div className="mb-4 text-xs text-[#0b5f53] bg-[#eef8f5] p-3 rounded-xl border border-[#cfe5dd]">
                    Tối đa <strong>{watchedAdults} người lớn</strong> và <strong>{watchedChildren} trẻ em</strong> (Sức chứa tổng: {totalOccupancy} khách)
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Form.Item
                      label="Giá cơ bản mỗi đêm"
                      htmlFor="edit-room-type-base-price"
                      validateStatus={errors.basePrice ? 'error' : ''}
                      help={
                        errors.basePrice?.message ??
                        (roomType?.basePrice === undefined
                          ? 'Để trống nếu muốn giữ nguyên giá hiện tại trên máy chủ'
                          : 'Giá phòng tiêu chuẩn mỗi đêm')
                      }
                    >
                      <Controller
                        name="basePrice"
                        control={control}
                        render={({ field }) => (
                          <InputNumber
                            controls={false}
                            keyboard={false}
                            changeOnWheel={false}
                            inputMode="numeric"
                            id="edit-room-type-base-price"
                            size="large"
                            min={0}
                            precision={0}
                            formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                            parser={parseIntegerInputNumber}
                            onKeyDown={blockNonIntegerKeyDown}
                            onPaste={(e) => blockInvalidIntegerPaste(e, { allowCommas: true })}
                            suffix="VND/đêm"
                            placeholder={
                              roomType?.basePrice !== undefined
                                ? 'VD: 1,500,000'
                                : 'Nhập giá cơ bản mới...'
                            }
                            className="w-full"
                            value={field.value}
                            onChange={(val) => field.onChange(val)}
                            disabled={isBusy}
                          />
                        )}
                      />
                    </Form.Item>

                    <Form.Item label="Trạng thái mở bán">
                      <label
                        htmlFor="edit-room-type-active"
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-3"
                      >
                        <Controller
                          name="active"
                          control={control}
                          render={({ field }) => (
                            <Switch
                              id="edit-room-type-active"
                              checked={field.value}
                              onChange={field.onChange}
                              aria-label="Cho phép mở bán hạng phòng"
                              checkedChildren="Mở bán"
                              unCheckedChildren="Tạm ngưng"
                              disabled={isBusy}
                            />
                          )}
                        />
                        <span className="text-sm text-[#344a44]">
                          {watchedValues.active ? 'Mở bán' : 'Tạm ngưng'}
                        </span>
                      </label>
                    </Form.Item>
                  </div>

                  <Form.Item
                    label="Mô tả loại phòng"
                    htmlFor="edit-room-type-description"
                    validateStatus={errors.description ? 'error' : ''}
                    help={errors.description?.message}
                    className="!mb-0"
                  >
                    <Controller
                      name="description"
                      control={control}
                      render={({ field }) => (
                        <Input.TextArea
                          {...field}
                          id="edit-room-type-description"
                          rows={3}
                          placeholder="Mô tả không gian, diện tích và các đặc điểm nổi bật..."
                          maxLength={1000}
                          showCount
                          disabled={isBusy}
                        />
                      )}
                    />
                  </Form.Item>
                </Form>
              ),
            },
            {
              key: 'amenities',
              label: 'Tiện ích hạng phòng',
              children: roomType && (
                <div className="pt-2">
                  <p className="text-sm text-[#526760] mb-4">
                    Các tiện ích này áp dụng chung cho mọi phòng thuộc hạng. Lưu mục này bằng nút “Lưu tiện ích hạng phòng”.
                  </p>
                  <HotelAmenitiesManager hotelId={hotelId} roomTypeId={roomType.id} roomTypeName={roomType.name} />
                </div>
              ),
            },
          ]}
        />
      </div>

      <div className="hotel-rooms-modal-footer">
        {tab === 'amenities' ? (
          <Button
            onClick={handleClose}
            disabled={isBusy}
            className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
          >
            Đóng
          </Button>
        ) : (
          <>
            {!hasChanges && (
              <span className="text-xs text-[#526760] mr-auto">Chưa có thay đổi mới</span>
            )}
            <Button
              onClick={handleClose}
              disabled={isBusy}
              className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
            >
              Hủy
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              form="edit-room-type-form"
              loading={isBusy}
              disabled={!hasChanges}
              className={`!min-h-[44px] !px-4 !rounded-xl font-semibold ${
                hasChanges ? '!bg-[#0b5f53] hover:!bg-[#08473e]' : ''
              }`}
            >
              Lưu thay đổi
            </Button>
          </>
        )}
      </div>
    </Modal>
  )
}
