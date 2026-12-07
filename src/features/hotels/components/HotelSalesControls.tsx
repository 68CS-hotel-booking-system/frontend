import { useState } from 'react'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Form, Input, Modal, Space } from 'antd'
import { useCurrentUser } from '@/features/auth'
import { errorMessage } from '@/shared/api/api-error'
import { changeHotelSalesStatus, type HotelSalesAction } from '../api/hotel-management-api'
import { hotelManagementKeys } from '../hooks/hotel-query-keys'
import type { HotelStatus } from '../model/hotel'

const labels: Record<HotelSalesAction, string> = {
  suspend: 'Tạm ngừng bán',
  resume: 'Mở bán lại',
  lock: 'Khóa bán',
  unlock: 'Gỡ khóa bán',
}

const impactNotes: Record<HotelSalesAction, string> = {
  suspend: 'Khách sạn sẽ ngừng nhận đặt phòng mới. Các đơn đặt phòng đã tạo trước đó vẫn được phục vụ bình thường.',
  resume: 'Khách sạn sẽ được phép mở bán lại trên hệ thống nếu hợp đồng hoa hồng còn hiệu lực.',
  lock: 'Khóa bán sẽ chặn toàn bộ đơn đặt phòng mới và yêu cầu nhập lý do cụ thể cho chủ khách sạn.',
  unlock: 'Gỡ khóa bán đưa khách sạn trở lại trạng thái có thể mở bán.',
}

export function HotelSalesControls({ hotelId, status }: { hotelId: string; status: HotelStatus }) {
  const { isAdmin, isOwner } = useCurrentUser()
  const [action, setAction] = useState<HotelSalesAction>()
  if (!isAdmin && !isOwner) return null

  const canSuspend = status === 'ACTIVE'
  const canResume = status === 'SUSPENDED'
  const canLock = isAdmin && status !== 'LOCKED' && ['DRAFT', 'ACTIVE', 'SUSPENDED'].includes(status)
  const canUnlock = isAdmin && status === 'LOCKED'
  const hasActions = canSuspend || canResume || canLock || canUnlock

  const emptyNote =
    status === 'LOCKED'
      ? 'Cơ sở đang bị khóa bán bởi quản trị viên. Vui lòng liên hệ bộ phận vận hành để biết thêm chi tiết.'
      : 'Thao tác tạm ngừng hoặc mở bán lại sẽ khả dụng sau khi hồ sơ được duyệt và chuyển sang trạng thái hoạt động.'

  return (
    <section
      aria-label="Trạng thái mở bán"
      className="rounded-2xl border border-[#dce7e3] bg-white p-5 space-y-3.5 shadow-2xs"
    >
      <div className="space-y-1">
        <h2 className="hotel-ov-card-title">Trạng thái mở bán</h2>
        <p className="text-xs text-[#526760] leading-relaxed m-0">
          Tạm ngừng hoặc khóa bán chặn đơn mới. Các đơn đã có vẫn được phục vụ.
        </p>
      </div>

      {hasActions ? (
        <Space wrap size={10}>
          {canSuspend && (
            <Button
              className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
              onClick={() => setAction('suspend')}
            >
              Tạm ngừng bán
            </Button>
          )}
          {canResume && (
            <Button
              type="primary"
              className="!min-h-[44px] !px-4 !bg-[#0b5f53] hover:!bg-[#08473e] !rounded-xl font-semibold"
              onClick={() => setAction('resume')}
            >
              Mở bán lại
            </Button>
          )}
          {canLock && (
            <Button
              danger
              className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
              onClick={() => setAction('lock')}
            >
              Khóa bán
            </Button>
          )}
          {canUnlock && (
            <Button
              className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
              onClick={() => setAction('unlock')}
            >
              Gỡ khóa bán
            </Button>
          )}
        </Space>
      ) : (
        <p className="m-0 rounded-xl bg-[#f7fbfa] border border-[#dce7e3] px-3.5 py-2.5 text-xs text-[#526760] leading-relaxed">
          {emptyNote}
        </p>
      )}

      <Modal
        width={500}
        open={Boolean(action)}
        title={action ? labels[action] : ''}
        onCancel={() => setAction(undefined)}
        footer={null}
        destroyOnHidden
      >
        {action && (
          <SalesStatusForm
            key={action}
            hotelId={hotelId}
            action={action}
            onCancel={() => setAction(undefined)}
            onComplete={() => setAction(undefined)}
          />
        )}
      </Modal>
    </section>
  )
}

function SalesStatusForm({
  hotelId,
  action,
  onCancel,
  onComplete,
}: {
  hotelId: string
  action: HotelSalesAction
  onCancel: () => void
  onComplete: () => void
}) {
  const client = useQueryClient()
  const isReasonRequired = action === 'lock' || action === 'unlock'
  const reason = isReasonRequired
    ? z.string().trim().min(1, 'Nhập lý do thay đổi.').max(500, 'Lý do tối đa 500 ký tự.')
    : z.string().trim().max(500, 'Lý do tối đa 500 ký tự.')
  const schema = z.object({ reason })
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { reason: '' } })
  const mutation = useMutation({
    mutationFn: (values: { reason: string }) => changeHotelSalesStatus(hotelId, action, values.reason),
    retry: false,
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: hotelManagementKeys.all })
      await client.invalidateQueries({ queryKey: ['discovery'] })
      onComplete()
    },
  })

  return (
    <Form
      layout="vertical"
      component="form"
      noValidate
      disabled={mutation.isPending}
      onSubmitCapture={form.handleSubmit((values) => mutation.mutate(values))}
      className="space-y-4 pt-2"
    >
      <p className="m-0 rounded-xl border border-[#dce7e3] bg-[#f7fbfa] px-3.5 py-2.5 text-xs text-[#344a44] leading-relaxed">
        {impactNotes[action]}
      </p>

      <Form.Item
        label="Lý do thay đổi"
        htmlFor="hotel-sales-reason"
        required={isReasonRequired}
        validateStatus={form.formState.errors.reason ? 'error' : undefined}
        help={form.formState.errors.reason?.message}
        className="!mb-0"
      >
        <Controller
          name="reason"
          control={form.control}
          render={({ field }) => (
            <Input.TextArea
              {...field}
              id="hotel-sales-reason"
              rows={3}
              maxLength={500}
              showCount
              placeholder={
                isReasonRequired
                  ? 'Nhập lý do thay đổi trạng thái (bắt buộc)...'
                  : 'Nhập lý do thay đổi trạng thái (không bắt buộc)...'
              }
              className="!rounded-xl"
            />
          )}
        />
      </Form.Item>

      {mutation.isError && (
        <Alert
          type="error"
          showIcon
          title="Chưa thể thay đổi trạng thái"
          description={errorMessage(mutation.error)}
        />
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[#dce7e3]">
        <Button
          type="default"
          onClick={onCancel}
          disabled={mutation.isPending}
          className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
        >
          Hủy
        </Button>
        <Button
          type="primary"
          danger={action === 'lock'}
          htmlType="submit"
          loading={mutation.isPending}
          className={`!min-h-[44px] !px-4 !rounded-xl font-semibold ${
            action === 'lock' ? '' : '!bg-[#0b5f53] hover:!bg-[#08473e]'
          }`}
        >
          Xác nhận {labels[action].toLowerCase()}
        </Button>
      </div>
    </Form>
  )
}
