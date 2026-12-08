import { useEffect } from 'react'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, App, Button, InputNumber, TimePicker } from 'antd'
import dayjs from 'dayjs'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { applyApiFieldErrors } from '@/shared/lib/form-errors'
import { blockInvalidIntegerPaste, blockNonIntegerKeyDown, parseIntegerInputNumber } from '@/shared/lib/numeric-input'
import { errorMessage } from '@/shared/api/api-error'
import {
  cancellationPolicyDefaults,
  cancellationPolicyTypes,
  describeHotelCancellationPolicy,
  formatHourDuration,
  normalizePolicyConfig,
  type CancellationPolicyType,
} from '@/shared/lib/cancellation-policy'
import { buildHotelPatch } from '../model/hotel-update'
import type { ManagementHotelDetail } from '../model/hotel'
import { useUpdateManagementHotelMutation } from '../hooks/use-update-hotel-mutation'

const schema = z
  .object({
    checkInTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Nhập giờ HH:mm.'),
    checkOutTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Nhập giờ HH:mm.'),
    cancellationPolicy: z.enum(cancellationPolicyTypes),
    freeCancellationHours: z.number().int().min(0).max(720),
    partialRefundHours: z.number().int().min(0).max(719),
    partialRefundPercent: z.number().int().min(0).max(99),
  })
  .superRefine((val, ctx) => {
    if (val.cancellationPolicy === 'FLEXIBLE' && val.freeCancellationHours < 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['freeCancellationHours'],
        message: 'Số giờ hủy miễn phí phải từ 1 đến 720 giờ.',
      })
    }
    if (val.cancellationPolicy === 'MODERATE') {
      if (val.freeCancellationHours < 2) {
        ctx.addIssue({
          code: 'custom',
          path: ['freeCancellationHours'],
          message: 'Số giờ hủy miễn phí phải từ 2 đến 720 giờ.',
        })
      }
      if (val.partialRefundHours < 1 || val.partialRefundHours >= val.freeCancellationHours) {
        ctx.addIssue({
          code: 'custom',
          path: ['partialRefundHours'],
          message: 'Mốc hoàn một phần phải từ 1 giờ và nhỏ hơn mốc hủy miễn phí.',
        })
      }
      if (val.partialRefundPercent < 1 || val.partialRefundPercent > 99) {
        ctx.addIssue({
          code: 'custom',
          path: ['partialRefundPercent'],
          message: 'Phần trăm hoàn một phần phải từ 1% đến 99%.',
        })
      }
    }
  })

type PolicyFormValues = z.infer<typeof schema>

const policyCards: ReadonlyArray<{
  type: CancellationPolicyType
  title: string
  badge: string
  summary: string
}> = [
  {
    type: 'FLEXIBLE',
    title: 'Linh hoạt',
    badge: '1 mốc miễn phí',
    summary: 'Hoàn 100% trước mốc hủy miễn phí; sát giờ hoặc No-show hoàn 0%.',
  },
  {
    type: 'MODERATE',
    title: 'Hoàn theo bậc',
    badge: '2 mốc thời gian',
    summary: 'Hoàn 100% sớm, hoàn một phần ở mốc giữa; sát giờ hoặc No-show hoàn 0%.',
  },
  {
    type: 'NON_REFUNDABLE',
    title: 'Không hoàn tiền',
    badge: '0% hoàn',
    summary: 'Khách không được hoàn tiền sau khi thanh toán trong mọi trường hợp hủy.',
  },
]

function toFormValues(hotel: ManagementHotelDetail): PolicyFormValues {
  const policy = normalizePolicyConfig(hotel)
  return {
    checkInTime: hotel.checkInTime.slice(0, 5),
    checkOutTime: hotel.checkOutTime.slice(0, 5),
    cancellationPolicy: policy.cancellationPolicy,
    freeCancellationHours: policy.freeCancellationHours,
    partialRefundHours: policy.partialRefundHours,
    partialRefundPercent: policy.partialRefundPercent,
  }
}

export function HotelPoliciesForm({ hotel }: { hotel: ManagementHotelDetail }) {
  const { message } = App.useApp()
  const mutation = useUpdateManagementHotelMutation(hotel.id)
  const {
    control,
    reset,
    setValue,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<PolicyFormValues>({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(hotel),
  })

  const initialPolicy = normalizePolicyConfig(hotel)
  const initialCheckIn = hotel.checkInTime.slice(0, 5)
  const initialCheckOut = hotel.checkOutTime.slice(0, 5)

  useEffect(() => {
    reset({
      checkInTime: initialCheckIn,
      checkOutTime: initialCheckOut,
      cancellationPolicy: initialPolicy.cancellationPolicy,
      freeCancellationHours: initialPolicy.freeCancellationHours,
      partialRefundHours: initialPolicy.partialRefundHours,
      partialRefundPercent: initialPolicy.partialRefundPercent,
    })
  }, [
    hotel.id,
    hotel.version,
    initialCheckIn,
    initialCheckOut,
    initialPolicy.cancellationPolicy,
    initialPolicy.freeCancellationHours,
    initialPolicy.partialRefundHours,
    initialPolicy.partialRefundPercent,
    reset,
  ])

  const selectedType = useWatch({ control, name: 'cancellationPolicy' })
  const freeHours = useWatch({ control, name: 'freeCancellationHours' })
  const partialHours = useWatch({ control, name: 'partialRefundHours' })
  const partialPercent = useWatch({ control, name: 'partialRefundPercent' })

  const previewText = describeHotelCancellationPolicy({
    cancellationPolicy: selectedType,
    freeCancellationHours: freeHours,
    partialRefundHours: partialHours,
    partialRefundPercent: partialPercent,
  })

  function handlePolicyTypeChange(nextType: CancellationPolicyType) {
    const defaults = cancellationPolicyDefaults(nextType)
    setValue('cancellationPolicy', defaults.cancellationPolicy, { shouldDirty: true, shouldValidate: true })
    setValue('freeCancellationHours', defaults.freeCancellationHours, { shouldDirty: true, shouldValidate: true })
    setValue('partialRefundHours', defaults.partialRefundHours, { shouldDirty: true, shouldValidate: true })
    setValue('partialRefundPercent', defaults.partialRefundPercent, { shouldDirty: true, shouldValidate: true })
  }

  return (
    <div className="surface-card !p-6 sm:!p-8 rounded-2xl border border-[#dce7e3] bg-white">
      <form
        className="space-y-8"
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.target as HTMLElement).closest('.ant-picker')) {
            event.preventDefault()
          }
        }}
        onSubmit={handleSubmit(async (values) => {
          if (mutation.isPending) return
          try {
            await mutation.mutateAsync(buildHotelPatch(hotel, values))
            reset(values)
            void message.success('Đã lưu giờ nhận/trả phòng và chính sách hủy.')
          } catch (error) {
            applyApiFieldErrors(error, setError)
            setError('root', { message: errorMessage(error) })
          }
        })}
      >
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="m-0 text-base font-semibold text-[#12211d]">Khung giờ nhận &amp; trả phòng</h2>
            <p className="m-0 text-xs text-[#4b605a]">
              Mốc giờ hủy miễn phí của khách được tính theo giờ nhận phòng tiêu chuẩn (giờ Việt Nam).
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="flex flex-col gap-1.5 min-w-0">
              <label className="text-xs font-semibold text-[#233832]" htmlFor="policy-check-in-time">
                Giờ nhận phòng tiêu chuẩn
              </label>
              <Controller
                name="checkInTime"
                control={control}
                render={({ field }) => (
                  <TimePicker
                    id="policy-check-in-time"
                    size="large"
                    style={{ width: '100%' }}
                    value={field.value ? dayjs(`2000-01-01T${field.value}`) : null}
                    onBlur={field.onBlur}
                    onChange={(value) => field.onChange(value?.format('HH:mm') ?? '')}
                    format="HH:mm"
                    allowClear={false}
                    showNow={false}
                    needConfirm={false}
                    disabled={mutation.isPending}
                    aria-label="Giờ nhận phòng tiêu chuẩn"
                  />
                )}
              />
              {errors.checkInTime && (
                <span className="text-xs text-[#a51c30]" role="alert">
                  {errors.checkInTime.message}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5 min-w-0">
              <label className="text-xs font-semibold text-[#233832]" htmlFor="policy-check-out-time">
                Giờ trả phòng tiêu chuẩn
              </label>
              <Controller
                name="checkOutTime"
                control={control}
                render={({ field }) => (
                  <TimePicker
                    id="policy-check-out-time"
                    size="large"
                    style={{ width: '100%' }}
                    value={field.value ? dayjs(`2000-01-01T${field.value}`) : null}
                    onBlur={field.onBlur}
                    onChange={(value) => field.onChange(value?.format('HH:mm') ?? '')}
                    format="HH:mm"
                    allowClear={false}
                    showNow={false}
                    needConfirm={false}
                    disabled={mutation.isPending}
                    aria-label="Giờ trả phòng tiêu chuẩn"
                  />
                )}
              />
              {errors.checkOutTime && (
                <span className="text-xs text-[#a51c30]" role="alert">
                  {errors.checkOutTime.message}
                </span>
              )}
            </div>
          </div>
        </section>

        <fieldset className="space-y-5 border-0 border-t border-[#e7f0ed] pt-7 m-0 p-0" disabled={mutation.isPending}>
          <div className="space-y-1">
            <legend className="text-base font-semibold text-[#12211d] p-0">Chính sách hủy &amp; hoàn tiền VNPay</legend>
            <p className="m-0 text-xs text-[#4b605a]">
              Chọn 1 trong 3 gói chính sách cho khách sạn. Thay đổi chỉ áp dụng với các đơn đặt mới.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5" role="radiogroup" aria-label="Loại chính sách hủy">
            {policyCards.map((card) => {
              const active = selectedType === card.type
              return (
                <label
                  key={card.type}
                  className={`relative flex flex-col justify-between gap-2.5 rounded-xl border p-4 cursor-pointer transition-colors ${
                    active
                      ? 'border-[#0b5f53] bg-[#f2f9f7] shadow-[0_0_0_1px_#0b5f53]'
                      : 'border-[#dce7e3] bg-white hover:border-[#8eb8ae]'
                  }`}
                >
                  <input
                    type="radio"
                    name="cancellationPolicy"
                    value={card.type}
                    checked={active}
                    onChange={() => handlePolicyTypeChange(card.type)}
                    className="sr-only"
                  />
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-[#12211d]">{card.title}</div>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          active ? 'bg-[#dcf0ea] text-[#0b5f53]' : 'bg-[#f1f5f4] text-[#4b605a]'
                        }`}
                      >
                        {card.badge}
                      </span>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        active ? 'border-[#0b5f53] bg-[#0b5f53]' : 'border-[#9db3ac] bg-white'
                      }`}
                    >
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </span>
                  </div>
                  <p className="m-0 text-xs leading-relaxed text-[#4b605a]">{card.summary}</p>
                </label>
              )
            })}
          </div>

          {selectedType !== 'NON_REFUNDABLE' && (
            <div className="rounded-xl border border-[#dce7e3] bg-[#fafdfc] p-4 sm:p-5">
              <div
                className={`grid gap-4 ${
                  selectedType === 'MODERATE' ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 max-w-xs'
                }`}
              >
                <div className="flex flex-col gap-1.5 min-w-0">
                  <label className="text-xs font-semibold text-[#233832]" htmlFor="policy-free-hours">
                    Hủy miễn phí 100% trước
                  </label>
                  <Controller
                    name="freeCancellationHours"
                    control={control}
                    render={({ field }) => (
                      <InputNumber
                        id="policy-free-hours"
                        size="large"
                        inputMode="numeric"
                        precision={0}
                        parser={parseIntegerInputNumber}
                        onKeyDown={blockNonIntegerKeyDown}
                        onPaste={blockInvalidIntegerPaste}
                        style={{ width: '100%' }}
                        min={selectedType === 'MODERATE' ? 2 : 1}
                        max={720}
                        suffix="giờ"
                        value={field.value}
                        onChange={(val) => field.onChange(typeof val === 'number' ? val : 0)}
                        aria-label="Số giờ hủy miễn phí"
                      />
                    )}
                  />
                  <span className="text-[11px] text-[#586e68] tabular-nums">
                    Tương đương {formatHourDuration(freeHours)} trước check-in
                  </span>
                  {errors.freeCancellationHours && (
                    <span className="text-xs text-[#a51c30]" role="alert">
                      {errors.freeCancellationHours.message}
                    </span>
                  )}
                </div>

                {selectedType === 'MODERATE' && (
                  <>
                    <div className="flex flex-col gap-1.5 min-w-0">
                      <label className="text-xs font-semibold text-[#233832]" htmlFor="policy-partial-hours">
                        Hoàn một phần trước
                      </label>
                      <Controller
                        name="partialRefundHours"
                        control={control}
                        render={({ field }) => (
                          <InputNumber
                            id="policy-partial-hours"
                            size="large"
                            inputMode="numeric"
                            precision={0}
                            parser={parseIntegerInputNumber}
                            onKeyDown={blockNonIntegerKeyDown}
                            onPaste={blockInvalidIntegerPaste}
                            style={{ width: '100%' }}
                            min={1}
                            max={719}
                            suffix="giờ"
                            value={field.value}
                            onChange={(val) => field.onChange(typeof val === 'number' ? val : 0)}
                            aria-label="Số giờ hoàn một phần"
                          />
                        )}
                      />
                      <span className="text-[11px] text-[#586e68] tabular-nums">
                        Tương đương {formatHourDuration(partialHours)} trước check-in
                      </span>
                      {errors.partialRefundHours && (
                        <span className="text-xs text-[#a51c30]" role="alert">
                          {errors.partialRefundHours.message}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5 min-w-0">
                      <label className="text-xs font-semibold text-[#233832]" htmlFor="policy-partial-percent">
                        Tỷ lệ hoàn một phần
                      </label>
                      <Controller
                        name="partialRefundPercent"
                        control={control}
                        render={({ field }) => (
                          <InputNumber
                            id="policy-partial-percent"
                            size="large"
                            inputMode="numeric"
                            precision={0}
                            parser={parseIntegerInputNumber}
                            onKeyDown={blockNonIntegerKeyDown}
                            onPaste={blockInvalidIntegerPaste}
                            style={{ width: '100%' }}
                            min={1}
                            max={99}
                            suffix="%"
                            value={field.value}
                            onChange={(val) => field.onChange(typeof val === 'number' ? val : 0)}
                            aria-label="Phần trăm hoàn một phần"
                          />
                        )}
                      />
                      <span className="text-[11px] text-[#586e68] tabular-nums">
                        Khách sạn giữ {100 - (partialPercent || 0)}% phí hủy
                      </span>
                      {errors.partialRefundPercent && (
                        <span className="text-xs text-[#a51c30]" role="alert">
                          {errors.partialRefundPercent.message}
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </fieldset>

        <section
          aria-label="Quy tắc áp dụng cho đơn đặt mới"
          className="rounded-xl border border-[#cde3dc] bg-[#f2f9f7] p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[#12211d]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0b5f53" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4" />
              <path d="M12 8h.01" />
            </svg>
            <span>Quy tắc áp dụng cho đơn đặt mới</span>
          </div>

          <div
            className={`grid gap-2.5 ${
              selectedType === 'MODERATE'
                ? 'grid-cols-1 sm:grid-cols-3'
                : selectedType === 'FLEXIBLE'
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1'
            }`}
          >
            {selectedType !== 'NON_REFUNDABLE' && (
              <div className="rounded-lg border border-[#cfe5dd] bg-white px-3.5 py-2.5 space-y-0.5">
                <div className="text-[11px] font-semibold text-[#0b5f53]">Trước {formatHourDuration(freeHours)}</div>
                <div className="text-sm font-bold text-[#12211d]">Hoàn 100%</div>
              </div>
            )}
            {selectedType === 'MODERATE' && (
              <div className="rounded-lg border border-[#f2dec0] bg-white px-3.5 py-2.5 space-y-0.5">
                <div className="text-[11px] font-semibold text-[#8a5300]">
                  Từ {formatHourDuration(partialHours)} đến &lt; {formatHourDuration(freeHours)}
                </div>
                <div className="text-sm font-bold text-[#12211d]">Hoàn {partialPercent}%</div>
              </div>
            )}
            <div className="rounded-lg border border-[#e7d4d0] bg-white px-3.5 py-2.5 space-y-0.5">
              <div className="text-[11px] font-semibold text-[#9a2b20]">
                {selectedType === 'NON_REFUNDABLE'
                  ? 'Mọi thời điểm sau khi đặt / No-show'
                  : selectedType === 'MODERATE'
                    ? `Dưới ${formatHourDuration(partialHours)} hoặc No-show`
                    : `Dưới ${formatHourDuration(freeHours)} hoặc No-show`}
              </div>
              <div className="text-sm font-bold text-[#12211d]">Hoàn 0%</div>
            </div>
          </div>

          <p className="m-0 text-sm font-medium text-[#1b312b] leading-relaxed">{previewText}</p>
          <p className="m-0 text-xs text-[#48605a] leading-relaxed">
            Khoản hoàn chỉ tính trên số tiền thực trả sau voucher và được hoàn về nguồn VNPay gốc. Thay đổi không ảnh hưởng các đơn đã đặt trước đó.
          </p>
        </section>

        {errors.root && <Alert type="error" showIcon title="Không thể lưu chính sách" description={errors.root.message} />}

        <div className="border-t border-[#e7f0ed] pt-5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#516761]">
            {isDirty ? 'Bạn có thay đổi chưa lưu.' : 'Mọi thay đổi đã được lưu.'}
          </span>
          <div className="flex items-center gap-2.5">
            {isDirty && (
              <Button disabled={mutation.isPending} onClick={() => reset(toFormValues(hotel))}>
                Đặt lại
              </Button>
            )}
            <Button
              type="primary"
              htmlType="submit"
              loading={mutation.isPending}
              disabled={!isDirty || mutation.isPending}
              className={
                !isDirty
                  ? '!bg-[#eef4f2] !border-[#d4e3de] !text-[#5f7871] !h-10 !px-5 !rounded-lg font-semibold'
                  : '!bg-[#0b5f53] hover:!bg-[#094d43] !border-[#0b5f53] !text-white !h-10 !px-5 !rounded-lg font-semibold'
              }
            >
              Lưu chính sách khách sạn
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
