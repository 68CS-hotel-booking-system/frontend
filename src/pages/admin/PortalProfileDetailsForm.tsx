import { useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Button, Input } from 'antd'
import {
  ExclamationCircleOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  SaveOutlined,
  UndoOutlined,
} from '@ant-design/icons'
import { Controller, useForm } from 'react-hook-form'
import {
  profileRequestSchema,
  useCurrentUser,
  useProfileMutation,
  type CurrentUser,
  type UpdateProfileRequest,
} from '@/features/auth'
import { ApiError, errorMessage } from '@/shared/api/api-error'
import { applyApiFieldErrors } from '@/shared/lib/form-errors'
import { blockNonPhoneKeyDown, sanitizePhoneInput } from '@/shared/lib/numeric-input'
import { PHONE_COUNTRY_CODES, combinePhoneNumber, splitPhoneNumber } from '@/shared/lib/phone-number'

export interface PortalProfileDetailsFormProps {
  user: CurrentUser
  isOwnerOnly: boolean
}

export function PortalProfileDetailsForm({ user, isOwnerOnly }: PortalProfileDetailsFormProps) {
  const mutation = useProfileMutation()
  const currentUser = useCurrentUser()
  const [saved, setSaved] = useState(false)
  const submitting = useRef(false)
  const errorSummaryRef = useRef<HTMLDivElement>(null)

  const form = useForm<UpdateProfileRequest>({
    resolver: zodResolver(profileRequestSchema),
    shouldFocusError: false,
    defaultValues: {
      fullName: user.fullName,
      phone: user.phone ?? '',
      expectedVersion: user.version,
    },
  })

  const focusErrorSummary = () => {
    requestAnimationFrame(() => {
      errorSummaryRef.current?.focus()
    })
  }

  const submit = async (values: UpdateProfileRequest) => {
    if (submitting.current) return
    submitting.current = true
    setSaved(false)
    try {
      const result = await mutation.mutateAsync(values)
      form.reset({
        fullName: result.fullName,
        phone: result.phone ?? '',
        expectedVersion: result.version,
      })
      setSaved(true)
    } catch (error) {
      applyApiFieldErrors(error, form.setError, ['fullName', 'phone'])
      focusErrorSummary()
    } finally {
      submitting.current = false
    }
  }

  const handleReset = () => {
    form.reset({
      fullName: user.fullName,
      phone: user.phone ?? '',
      expectedVersion: user.version,
    })
    mutation.reset()
    setSaved(false)
  }

  const errors = form.formState.errors
  const errorItems = [
    errors.fullName?.message
      ? { id: 'portal-profile-name', label: 'Họ và tên', message: errors.fullName.message }
      : null,
    errors.phone?.message
      ? { id: 'portal-profile-phone', label: 'Số điện thoại', message: errors.phone.message }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null)

  const staleProfile =
    mutation.error instanceof ApiError && mutation.error.code === 'STALE_USER_VERSION'

  const statusText = mutation.isPending
    ? 'Đang lưu thay đổi…'
    : form.formState.isDirty
      ? 'Có thay đổi chưa lưu'
      : saved
        ? 'Đã lưu thay đổi'
        : 'Chưa có thay đổi'

  return (
    <form
      onSubmit={(event) => void form.handleSubmit(submit, focusErrorSummary)(event)}
      className="flex flex-col gap-5"
      aria-labelledby="portal-profile-details-title"
      noValidate
    >
      {errorItems.length > 0 && (
        <div
          ref={errorSummaryRef}
          role="alert"
          tabIndex={-1}
          aria-labelledby="portal-profile-error-summary-title"
          className="portal-profile-error-summary"
        >
          <div className="flex items-start gap-2.5">
            <ExclamationCircleOutlined className="mt-0.5 text-base shrink-0 text-admin-danger" aria-hidden="true" />
            <div className="min-w-0">
              <h3 id="portal-profile-error-summary-title" className="portal-profile-alert-title">
                Vui lòng kiểm tra lại thông tin đã nhập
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

      {/* Card 1: Thông tin định danh */}
      <section className="console-card p-5 sm:p-6 flex flex-col gap-5" aria-labelledby="portal-profile-details-title">
        <div className="flex flex-col gap-1 pb-4 border-b border-admin-border">
          <h2 id="portal-profile-details-title" className="portal-profile-card-title">
            Hồ sơ tài khoản cổng quản lý
          </h2>
          <p className="text-[13px] text-admin-muted m-0">
            {isOwnerOnly
              ? 'Thông tin hiển thị cho đội ngũ vận hành StayHub và đối tác liên hệ.'
              : 'Thông tin định danh tài khoản quản trị viên trong hệ thống.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Họ và tên */}
          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="min-h-[24px] flex items-center">
              <label htmlFor="portal-profile-name" className="text-[13px] font-semibold text-admin-ink">
                Họ và tên <span aria-hidden="true" className="text-admin-danger">*</span>
                <span className="sr-only"> (bắt buộc)</span>
              </label>
            </div>
            <Controller
              name="fullName"
              control={form.control}
              render={({ field }) => (
                <Input
                  {...field}
                  id="portal-profile-name"
                  className="portal-profile-input"
                  autoComplete="name"
                  maxLength={100}
                  required
                  readOnly={mutation.isPending}
                  placeholder="Nhập họ và tên đầy đủ"
                  status={errors.fullName ? 'error' : undefined}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={errors.fullName ? 'portal-profile-name-error' : 'portal-profile-name-hint'}
                />
              )}
            />
            <p id="portal-profile-name-hint" className="text-xs text-admin-muted m-0">
              Tên người đại diện tài khoản ({isOwnerOnly ? 'Chủ khách sạn' : 'Quản trị viên'}).
            </p>
            {errors.fullName && (
              <p id="portal-profile-name-error" role="alert" className="text-xs font-medium text-admin-danger m-0">
                {errors.fullName.message}
              </p>
            )}
          </div>

          {/* Email đăng nhập (Read-only) */}
          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="min-h-[24px] flex items-center justify-between gap-2 flex-wrap">
              <label htmlFor="portal-profile-email" className="text-[13px] font-semibold text-admin-ink">
                Email đăng nhập
              </label>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                  user.emailVerified
                    ? 'bg-admin-success-soft text-admin-success border-admin-success-border'
                    : 'bg-admin-warning-soft text-admin-warning-ink border-admin-warning-border'
                }`}
              >
                <SafetyCertificateOutlined aria-hidden="true" className="text-[11px]" />
                <span>{user.emailVerified ? 'Đã xác minh' : 'Chưa xác minh'}</span>
              </span>
            </div>
            <Input
              id="portal-profile-email"
              type="email"
              className="portal-profile-input portal-profile-readonly"
              suffix={<LockOutlined aria-hidden="true" className="text-admin-muted" />}
              value={user.email}
              readOnly
              autoComplete="email"
              aria-describedby="portal-profile-email-hint"
            />
            <p id="portal-profile-email-hint" className="text-xs text-admin-muted m-0">
              Email được cố định để đăng nhập cổng quản lý và nhận thông báo hệ thống.
            </p>
          </div>
        </div>
      </section>

      {/* Card 2: Thông tin liên hệ vận hành */}
      <section className="console-card p-5 sm:p-6 flex flex-col gap-4" aria-labelledby="portal-profile-contact-title">
        <div className="flex flex-col gap-1 pb-3 border-b border-admin-border">
          <h3 id="portal-profile-contact-title" className="portal-profile-subcard-title">
            Số điện thoại liên hệ trực tiếp
          </h3>
        </div>

        <div className="flex flex-col gap-1.5 max-w-xl">
          <label htmlFor="portal-profile-phone" className="text-[13px] font-semibold text-admin-ink">
            Số điện thoại <span aria-hidden="true" className="text-admin-danger">*</span>
            <span className="sr-only"> (bắt buộc)</span>
          </label>
          <Controller
            name="phone"
            control={form.control}
            render={({ field }) => {
              const { prefix, number } = splitPhoneNumber(field.value)
              return (
                <div className="portal-profile-phone-row">
                  <select
                    className="portal-profile-select"
                    aria-label="Mã quốc gia"
                    value={prefix}
                    autoComplete="tel-country-code"
                    disabled={mutation.isPending}
                    onChange={(event) => {
                      const code = event.target.value
                      field.onChange(!code ? '+' : number.startsWith('+') ? code : code + number)
                    }}
                  >
                    {PHONE_COUNTRY_CODES.map((code) => (
                      <option key={code.value || 'full'} value={code.value}>
                        {code.label}
                      </option>
                    ))}
                  </select>
                  <Input
                    {...field}
                    id="portal-profile-phone"
                    className="portal-profile-input"
                    type="tel"
                    inputMode="tel"
                    autoComplete={prefix ? 'tel-national' : 'tel'}
                    value={number}
                    maxLength={30 - prefix.length}
                    onKeyDown={blockNonPhoneKeyDown}
                    onChange={(event) => {
                      const value = sanitizePhoneInput(event.target.value)
                      field.onChange(combinePhoneNumber(prefix, value))
                    }}
                    placeholder={prefix === '+84' ? '0912 345 678' : 'Nhập số điện thoại liên hệ'}
                    required
                    readOnly={mutation.isPending}
                    status={errors.phone ? 'error' : undefined}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'portal-profile-phone-error' : 'portal-profile-phone-hint'}
                  />
                </div>
              )
            }}
          />
          <p id="portal-profile-phone-hint" className="text-xs text-admin-muted m-0">
            {isOwnerOnly
              ? 'Khách lưu trú và đội ngũ StayHub dùng số này khi cần hỗ trợ vận hành.'
              : 'Dùng để liên hệ nội bộ trong quá trình vận hành hệ thống.'}
          </p>
          {errors.phone && (
            <p id="portal-profile-phone-error" role="alert" className="text-xs font-medium text-admin-danger m-0">
              {errors.phone.message}
            </p>
          )}
        </div>
      </section>

      {mutation.isError && (
        <Alert
          type="error"
          showIcon
          title={errorMessage(mutation.error)}
          action={
            staleProfile ? (
              <Button
                size="small"
                loading={currentUser.isFetching}
                onClick={() => {
                  void currentUser.refetch().then((result) => {
                    if (!result.isSuccess) return
                    form.reset({
                      fullName: result.data.fullName,
                      phone: result.data.phone ?? '',
                      expectedVersion: result.data.version,
                    })
                    mutation.reset()
                    setSaved(false)
                  })
                }}
              >
                Tải lại hồ sơ
              </Button>
            ) : undefined
          }
        />
      )}

      {saved && !form.formState.isDirty && (
        <Alert type="success" showIcon title="Đã cập nhật thông tin hồ sơ thành công." role="status" />
      )}

      {/* Action Footer */}
      <div className="console-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            htmlType="button"
            icon={<UndoOutlined aria-hidden="true" />}
            disabled={!form.formState.isDirty || mutation.isPending}
            onClick={handleReset}
            className="portal-profile-reset-btn !min-h-[44px] !rounded-[10px]"
          >
            Hoàn tác
          </Button>
          <span
            className={`text-xs font-medium ${
              form.formState.isDirty ? 'text-admin-teal' : 'text-admin-muted'
            }`}
            aria-live="polite"
          >
            {statusText}
          </span>
        </div>

        <Button
          htmlType="submit"
          type="primary"
          icon={<SaveOutlined aria-hidden="true" />}
          loading={mutation.isPending}
          disabled={!form.formState.isDirty}
          className="portal-profile-submit-btn !min-h-[44px] !px-5 !rounded-[10px] !font-semibold"
        >
          Lưu thay đổi
        </Button>
      </div>
    </form>
  )
}
