import { useEffect, useId, useMemo } from 'react'
import { App as AntApp, Button, Input, InputNumber, Rate, Select } from 'antd'
import { Controller, useForm, useWatch } from 'react-hook-form'
import {
  ClockCircleOutlined,
  CompassOutlined,
  EnvironmentOutlined,
  LinkOutlined,
  MailOutlined,
  PhoneOutlined,
  SaveOutlined,
  ShopOutlined,
  UndoOutlined,
} from '@ant-design/icons'
import { applyApiFieldErrors } from '@/shared/lib/form-errors'
import {
  blockInvalidDecimalPaste,
  blockInvalidIntegerPaste,
  blockNonDecimalKeyDown,
  blockNonIntegerKeyDown,
  blockNonPhoneKeyDown,
  blockNonTimeKeyDown,
  parseIntegerInputNumber,
  sanitizePhoneInput,
  sanitizeTimeInput,
} from '@/shared/lib/numeric-input'
import { errorMessage } from '@/shared/api/api-error'
import { SectionCard } from '@/shared/ui/SectionCard'
import { buildHotelPatch } from '../model/hotel-update'
import { useUpdateManagementHotelMutation } from '../hooks/use-update-hotel-mutation'
import type { CityItem, ManagementHotelDetail } from '../model/hotel'

interface HotelGeneralEditFormProps {
  hotel: ManagementHotelDetail
  cities: CityItem[]
}

const CHECK_IN_CHIPS = ['13:00', '14:00', '15:00']
const CHECK_OUT_CHIPS = ['10:00', '11:00', '12:00']

export function HotelGeneralEditForm({ hotel, cities }: HotelGeneralEditFormProps) {
  const formId = useId()
  const { message } = AntApp.useApp()
  const mutation = useUpdateManagementHotelMutation(hotel.id)

  const defaultValues = useMemo(
    () => ({
      name: hotel.name,
      starRating: hotel.starRating,
      cityId: hotel.cityId,
      address: hotel.address,
      contactPhone: hotel.contactPhone ?? '',
      contactEmail: hotel.contactEmail ?? '',
      latitude: hotel.latitude,
      longitude: hotel.longitude,
      checkInTime: hotel.checkInTime ? hotel.checkInTime.slice(0, 5) : '14:00',
      checkOutTime: hotel.checkOutTime ? hotel.checkOutTime.slice(0, 5) : '12:00',
      ownerUserId: hotel.ownerUserId,
      description: hotel.description ?? '',
    }),
    [hotel],
  )

  const form = useForm({
    defaultValues,
  })

  useEffect(() => {
    form.reset(defaultValues, { keepDirtyValues: true })
  }, [defaultValues, form])

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (form.formState.isDirty) {
        e.preventDefault()
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [form.formState.isDirty])

  const handleSaveAll = async (values: typeof defaultValues) => {
    if (mutation.isPending) return
    form.clearErrors('root')
    try {
      const updated = await mutation.mutateAsync(buildHotelPatch(hotel, values))
      form.reset({ ...values, name: updated.name, description: updated.description ?? '' })
      void message.success('Đã lưu hồ sơ khách sạn lên máy chủ.')
    } catch (error) {
      applyApiFieldErrors(error, form.setError)
      form.setError('root', { message: errorMessage(error) })
    }
  }

  const handleOpenGoogleMaps = () => {
    const lat = form.getValues('latitude')
    const lng = form.getValues('longitude')
    const address = form.getValues('address')
    const cityName = cities.find((c) => c.id === form.getValues('cityId'))?.name || ''
    if (lat && lng) {
      window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank')
    } else if (address) {
      window.open(
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, ${cityName}`)}`,
        '_blank',
      )
    }
  }

  const checkInValue = useWatch({ control: form.control, name: 'checkInTime' })
  const checkOutValue = useWatch({ control: form.control, name: 'checkOutTime' })

  const errorEntries = Object.entries(form.formState.errors).filter(
    (entry): entry is [string, { message: string }] => Boolean(entry[1]?.message),
  )

  return (
    <div className="hotel-general-edit-form space-y-5">
      {errorEntries.length > 0 && (
        <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#9b2c22] space-y-1">
          {errorEntries.map(([field, error]) => (
            <p key={field} role="alert" className="m-0">
              {error.message}
            </p>
          ))}
        </div>
      )}

      <form onSubmit={(e) => void form.handleSubmit(handleSaveAll)(e)}>
        <fieldset disabled={mutation.isPending} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* CỘT TRÁI (8 / 12) - THÔNG TIN ĐỊNH DANH, LIÊN HỆ & VỊ TRÍ */}
            <div className="lg:col-span-8 space-y-6">
              <SectionCard
                id="identity-section"
                title="Thông tin định danh & Liên hệ"
                description="Tên hiển thị, thông tin liên hệ chính và giới thiệu tổng quan cho khách đặt phòng."
              >
                <div className="space-y-5">
                  <div>
                    <label
                      htmlFor={`${formId}-name`}
                      className="block text-xs font-semibold text-[#182623] mb-1.5"
                    >
                      Tên khách sạn <span className="text-rose-500">*</span>
                    </label>
                    <Controller
                      name="name"
                      control={form.control}
                      render={({ field }) => (
                        <Input
                          {...field}
                          id={`${formId}-name`}
                          size="large"
                          prefix={<ShopOutlined className="text-[#5c726d]" />}
                          placeholder="Ví dụ: StayHub Grand Luxury Hotel"
                          className="!rounded-lg font-medium"
                        />
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor={`${formId}-contactPhone`}
                        className="block text-xs font-semibold text-[#182623] mb-1.5"
                      >
                        Số điện thoại liên hệ
                      </label>
                      <Controller
                        name="contactPhone"
                        control={form.control}
                        render={({ field }) => (
                          <Input
                            {...field}
                            id={`${formId}-contactPhone`}
                            size="large"
                            type="tel"
                            inputMode="tel"
                            maxLength={16}
                            onKeyDown={blockNonPhoneKeyDown}
                            onChange={(event) => field.onChange(sanitizePhoneInput(event.target.value))}
                            aria-label="Số điện thoại liên hệ"
                            prefix={<PhoneOutlined className="text-[#5c726d]" />}
                            placeholder="Ví dụ: 0901 234 567"
                            className="!rounded-lg tabular-nums"
                          />
                        )}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`${formId}-contactEmail`}
                        className="block text-xs font-semibold text-[#182623] mb-1.5"
                      >
                        Email liên hệ
                      </label>
                      <Controller
                        name="contactEmail"
                        control={form.control}
                        render={({ field }) => (
                          <Input
                            {...field}
                            id={`${formId}-contactEmail`}
                            size="large"
                            type="email"
                            maxLength={255}
                            aria-label="Email liên hệ"
                            prefix={<MailOutlined className="text-[#5c726d]" />}
                            placeholder="contact@khachsan.vn"
                            className="!rounded-lg"
                          />
                        )}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`${formId}-starRating`}
                      className="block text-xs font-semibold text-[#182623] mb-1.5"
                    >
                      Tiêu chuẩn sao (1 – 5 sao)
                    </label>
                    <Controller
                      name="starRating"
                      control={form.control}
                      render={({ field }) => (
                        <div className="flex items-center gap-3.5 flex-wrap">
                          <InputNumber
                            id={`${formId}-starRating`}
                            size="large"
                            inputMode="numeric"
                            precision={0}
                            min={1}
                            max={5}
                            parser={parseIntegerInputNumber}
                            onKeyDown={blockNonIntegerKeyDown}
                            onPaste={blockInvalidIntegerPaste}
                            value={field.value}
                            onChange={(val) => field.onChange(val)}
                            style={{ width: 84 }}
                            className="!rounded-lg tabular-nums"
                          />
                          <Rate
                            value={field.value ?? undefined}
                            onChange={(val) => field.onChange(val)}
                            className="text-amber-500 text-base"
                          />
                          <span className="text-xs text-[#556b66]">
                            {field.value ? `${field.value} sao` : 'Chưa xếp hạng'}
                          </span>
                        </div>
                      )}
                    />
                  </div>

                  <div className="pt-1">
                    <label
                      htmlFor={`${formId}-description`}
                      className="block text-xs font-semibold text-[#182623] mb-1.5"
                    >
                      Mô tả &amp; Điểm nổi bật
                    </label>
                    <Controller
                      name="description"
                      control={form.control}
                      render={({ field }) => (
                        <Input.TextArea
                          {...field}
                          id={`${formId}-description`}
                          rows={5}
                          showCount
                          maxLength={2000}
                          placeholder="Giới thiệu về phong cách kiến trúc, tầm nhìn, tiện ích xung quanh, khoảng cách tới bãi biển hoặc trung tâm thành phố..."
                          className="!rounded-lg text-sm leading-relaxed"
                        />
                      )}
                    />
                    <p className="mt-2 mb-0 text-xs text-[#647873]">
                      Nêu rõ phong cách lưu trú, vị trí nổi bật và điểm thu hút khách (tối đa 2.000 ký tự).
                    </p>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                id="location-section"
                title="Vị trí & Tọa độ"
                description="Địa chỉ hiển thị cho khách và tọa độ định vị trên bản đồ."
                extra={
                  <Button
                    type="default"
                    size="small"
                    icon={<LinkOutlined />}
                    onClick={handleOpenGoogleMaps}
                    title="Mở địa chỉ này trên Google Maps"
                    className="!rounded-lg !text-xs !text-[#3b524d] hover:!text-[#0b5f53] hover:!border-[#0b5f53]"
                  >
                    Mở Google Maps
                  </Button>
                }
              >
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor={`${formId}-cityId`}
                        className="block text-xs font-semibold text-[#182623] mb-1.5"
                      >
                        Tỉnh / Thành phố <span className="text-rose-500">*</span>
                      </label>
                      <Controller
                        name="cityId"
                        control={form.control}
                        render={({ field }) => (
                          <Select
                            {...field}
                            id={`${formId}-cityId`}
                            size="large"
                            showSearch
                            style={{ width: '100%' }}
                            disabled
                            placeholder="Thành phố đã đăng ký"
                            optionFilterProp="label"
                            options={cities.map((c) => ({ value: c.id, label: c.name }))}
                          />
                        )}
                      />
                      <p className="mt-1.5 mb-0 text-xs text-[#647873]">
                        Thành phố cố định theo hồ sơ đã đăng ký.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor={`${formId}-address`}
                        className="block text-xs font-semibold text-[#182623] mb-1.5"
                      >
                        Địa chỉ chi tiết <span className="text-rose-500">*</span>
                      </label>
                      <Controller
                        name="address"
                        control={form.control}
                        render={({ field }) => (
                          <Input
                            {...field}
                            id={`${formId}-address`}
                            size="large"
                            prefix={<EnvironmentOutlined className="text-[#5c726d]" />}
                            placeholder="Số nhà, tên đường, phường/xã..."
                            className="!rounded-lg"
                          />
                        )}
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#e8efec]">
                    <span className="block text-xs font-semibold text-[#475d58] mb-3">
                      Tọa độ GPS
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor={`${formId}-latitude`}
                          className="block text-xs font-medium text-[#475d58] mb-1.5"
                        >
                          Vĩ độ (Latitude)
                        </label>
                        <Controller
                          name="latitude"
                          control={form.control}
                          render={({ field }) => (
                            <InputNumber
                              {...field}
                              id={`${formId}-latitude`}
                              size="large"
                              inputMode="decimal"
                              onKeyDown={(e) => blockNonDecimalKeyDown(e, { allowNegative: true })}
                              onPaste={(e) => blockInvalidDecimalPaste(e, { allowNegative: true })}
                              value={field.value ?? undefined}
                              step={0.0001}
                              style={{ width: '100%' }}
                              className="!rounded-lg tabular-nums"
                              prefix={<CompassOutlined className="text-[#5c726d]" />}
                              placeholder="16.0544"
                            />
                          )}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`${formId}-longitude`}
                          className="block text-xs font-medium text-[#475d58] mb-1.5"
                        >
                          Kinh độ (Longitude)
                        </label>
                        <Controller
                          name="longitude"
                          control={form.control}
                          render={({ field }) => (
                            <InputNumber
                              {...field}
                              id={`${formId}-longitude`}
                              size="large"
                              inputMode="decimal"
                              onKeyDown={(e) => blockNonDecimalKeyDown(e, { allowNegative: true })}
                              onPaste={(e) => blockInvalidDecimalPaste(e, { allowNegative: true })}
                              value={field.value ?? undefined}
                              step={0.0001}
                              style={{ width: '100%' }}
                              className="!rounded-lg tabular-nums"
                              prefix={<CompassOutlined className="text-[#5c726d]" />}
                              placeholder="108.2022"
                            />
                          )}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </SectionCard>
            </div>

            {/* CỘT PHẢI (4 / 12) - GIỜ NHẬN & TRẢ PHÒNG */}
            <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-[152px]">
              <div className="rounded-xl border border-[#dce7e3] bg-white p-5 space-y-5">
                <div className="pb-3.5 border-b border-[#e8efec]">
                  <h3 className="text-sm font-semibold text-[#13221f] m-0">
                    Giờ nhận &amp; trả phòng
                  </h3>
                  <p className="text-xs text-[#556b66] mt-1 mb-0">
                    Khung giờ đón và trả khách áp dụng mặc định cho mọi đặt phòng.
                  </p>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor={`${formId}-checkInTime`}
                    className="block text-xs font-semibold text-[#182623]"
                  >
                    Giờ nhận phòng <span className="text-rose-500">*</span>
                  </label>
                  <Controller
                    name="checkInTime"
                    control={form.control}
                    render={({ field }) => (
                      <Input
                        {...field}
                        id={`${formId}-checkInTime`}
                        size="large"
                        inputMode="numeric"
                        maxLength={5}
                        onKeyDown={blockNonTimeKeyDown}
                        onChange={(event) => field.onChange(sanitizeTimeInput(event.target.value))}
                        prefix={<ClockCircleOutlined className="text-[#5c726d]" />}
                        placeholder="14:00"
                        className="!rounded-lg font-mono text-sm tabular-nums"
                      />
                    )}
                  />
                  <div className="flex items-center gap-1.5 pt-0.5 flex-wrap">
                    <span className="text-xs text-[#647873]">Chọn nhanh:</span>
                    {CHECK_IN_CHIPS.map((chip) => {
                      const isActive = checkInValue === chip
                      return (
                        <button
                          key={chip}
                          type="button"
                          disabled={mutation.isPending}
                          onClick={() => form.setValue('checkInTime', chip, { shouldDirty: true })}
                          style={isActive ? { color: '#ffffff' } : undefined}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium font-mono tabular-nums transition-colors cursor-pointer border-0 disabled:opacity-60 disabled:cursor-not-allowed ${
                            isActive
                              ? 'bg-[#0b5f53] text-white'
                              : 'bg-[#f2f6f4] text-[#354c47] hover:bg-[#e5f2ee] hover:text-[#0b5f53]'
                          }`}
                        >
                          {chip}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="space-y-2 pt-4 border-t border-[#e8efec]">
                  <label
                    htmlFor={`${formId}-checkOutTime`}
                    className="block text-xs font-semibold text-[#182623]"
                  >
                    Giờ trả phòng <span className="text-rose-500">*</span>
                  </label>
                  <Controller
                    name="checkOutTime"
                    control={form.control}
                    render={({ field }) => (
                      <Input
                        {...field}
                        id={`${formId}-checkOutTime`}
                        size="large"
                        inputMode="numeric"
                        maxLength={5}
                        onKeyDown={blockNonTimeKeyDown}
                        onChange={(event) => field.onChange(sanitizeTimeInput(event.target.value))}
                        prefix={<ClockCircleOutlined className="text-[#5c726d]" />}
                        placeholder="12:00"
                        className="!rounded-lg font-mono text-sm tabular-nums"
                      />
                    )}
                  />
                  <div className="flex items-center gap-1.5 pt-0.5 flex-wrap">
                    <span className="text-xs text-[#647873]">Chọn nhanh:</span>
                    {CHECK_OUT_CHIPS.map((chip) => {
                      const isActive = checkOutValue === chip
                      return (
                        <button
                          key={chip}
                          type="button"
                          disabled={mutation.isPending}
                          onClick={() => form.setValue('checkOutTime', chip, { shouldDirty: true })}
                          style={isActive ? { color: '#ffffff' } : undefined}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium font-mono tabular-nums transition-colors cursor-pointer border-0 disabled:opacity-60 disabled:cursor-not-allowed ${
                            isActive
                              ? 'bg-[#0b5f53] text-white'
                              : 'bg-[#f2f6f4] text-[#354c47] hover:bg-[#e5f2ee] hover:text-[#0b5f53]'
                          }`}
                        >
                          {chip}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[#647873] px-1 m-0">
                Các ô để trống sẽ không xóa dữ liệu đã lưu trước đó trên máy chủ.
              </p>
            </div>
          </div>

          {/* THANH THAO TÁC HỢP NHẤT */}
          <div className="sticky bottom-3 z-20 mt-6 rounded-xl border border-[#dce7e3] bg-white/95 backdrop-blur-sm px-4 py-3 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-[#354c47]">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  form.formState.isDirty ? 'bg-amber-500' : 'bg-[#0b5f53]'
                }`}
              />
              <span>
                {form.formState.isDirty
                  ? 'Có thay đổi chưa lưu.'
                  : 'Hồ sơ đã đồng bộ với máy chủ.'}
              </span>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              <Button
                icon={<UndoOutlined />}
                disabled={!form.formState.isDirty || mutation.isPending}
                onClick={() => form.reset()}
                className="!rounded-lg"
              >
                Hoàn tác
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                icon={<SaveOutlined />}
                disabled={!form.formState.isDirty || mutation.isPending}
                className="!bg-[#0b5f53] hover:!bg-[#08473e] !rounded-lg font-semibold disabled:!bg-[#f0f2f1] disabled:!text-[#8c9e99] disabled:!border-[#dce7e3]"
              >
                Lưu thay đổi
              </Button>
            </div>
          </div>
        </fieldset>
      </form>
    </div>
  )
}
