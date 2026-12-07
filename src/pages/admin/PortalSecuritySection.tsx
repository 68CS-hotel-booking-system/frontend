import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, App, Button, Input } from 'antd'
import {
  ExclamationCircleOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  LockOutlined,
  LogoutOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons'
import { Controller, useForm } from 'react-hook-form'
import {
  accountPasswordSchema,
  useAuthAction,
  type AccountPasswordValues,
  type CurrentUser,
} from '@/features/auth'
import { errorMessage } from '@/shared/api/api-error'
import { applyApiFieldErrors } from '@/shared/lib/form-errors'
import { formatRoleLabel } from '@/shared/lib/format'

const PASSWORD_FIELDS = [
  {
    name: 'currentPassword',
    label: 'Mật khẩu hiện tại',
    autoComplete: 'current-password',
    placeholder: 'Nhập mật khẩu đang sử dụng',
  },
  {
    name: 'newPassword',
    label: 'Mật khẩu mới',
    autoComplete: 'new-password',
    placeholder: 'Tối thiểu 8 ký tự',
  },
  {
    name: 'confirmPassword',
    label: 'Xác nhận mật khẩu mới',
    autoComplete: 'new-password',
    placeholder: 'Nhập lại mật khẩu mới',
  },
] as const

export interface PortalSecuritySectionProps {
  user: CurrentUser
  onLogout: () => void
  isLoggingOut: boolean
}

export function PortalSecuritySection({ user, onLogout, isLoggingOut }: PortalSecuritySectionProps) {
  const mutation = useAuthAction('password')
  const navigate = useNavigate()
  const { message } = App.useApp()
  const submitting = useRef(false)
  const errorSummaryRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState<Partial<Record<keyof AccountPasswordValues, boolean>>>({})

  const form = useForm<AccountPasswordValues>({
    resolver: zodResolver(accountPasswordSchema),
    shouldFocusError: false,
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  const focusErrorSummary = () => {
    requestAnimationFrame(() => {
      errorSummaryRef.current?.focus()
    })
  }

  const submit = async ({ currentPassword, newPassword: nextPassword }: AccountPasswordValues) => {
    if (submitting.current) return
    submitting.current = true
    try {
      await mutation.mutateAsync({ currentPassword, newPassword: nextPassword })
      form.reset()
      void message.success('Đã đổi mật khẩu. Vui lòng đăng nhập lại.')
      void navigate('/admin/login', { replace: true })
    } catch (error) {
      applyApiFieldErrors(error, form.setError, ['currentPassword', 'newPassword'])
      focusErrorSummary()
    } finally {
      submitting.current = false
    }
  }

  const errors = form.formState.errors
  const errorItems = PASSWORD_FIELDS.flatMap((field) => {
    const fieldError = errors[field.name]
    return fieldError?.message
      ? [{ id: `portal-security-${field.name}`, label: field.label, message: fieldError.message }]
      : []
  })

  return (
    <div className="flex flex-col gap-5">
      {/* Card 1: Đổi mật khẩu */}
      <form
        onSubmit={(event) => void form.handleSubmit(submit, focusErrorSummary)(event)}
        className="console-card p-5 sm:p-6 flex flex-col gap-5"
        aria-labelledby="portal-password-title"
        noValidate
      >
        <div className="flex flex-col gap-1 pb-4 border-b border-admin-border">
          <h2 id="portal-password-title" className="portal-profile-card-title">
            Đổi mật khẩu
          </h2>
          <p className="text-[13px] text-admin-muted m-0">
            Mật khẩu dài 8–128 ký tự. Không bắt buộc chữ hoa, số hay ký tự đặc biệt.
          </p>
        </div>

        {errorItems.length > 0 && (
          <div
            ref={errorSummaryRef}
            role="alert"
            tabIndex={-1}
            aria-labelledby="portal-password-error-summary-title"
            className="portal-profile-error-summary"
          >
            <div className="flex items-start gap-2.5">
              <ExclamationCircleOutlined className="mt-0.5 text-base shrink-0 text-admin-danger" aria-hidden="true" />
              <div className="min-w-0">
                <h3 id="portal-password-error-summary-title" className="portal-profile-alert-title">
                  Không thể cập nhật mật khẩu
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

        <div className="flex flex-col gap-4 max-w-xl">
          {PASSWORD_FIELDS.map(({ name, label, autoComplete, placeholder }) => {
            const fieldError = errors[name]
            const inputId = `portal-security-${name}`
            const hintId = name === 'newPassword' ? 'portal-security-password-hint' : undefined
            const describedBy = [hintId, fieldError ? `${inputId}-error` : undefined]
              .filter(Boolean)
              .join(' ')

            return (
              <div key={name} className="flex flex-col gap-1.5">
                <label htmlFor={inputId} className="text-[13px] font-semibold text-admin-ink">
                  {label} <span aria-hidden="true" className="text-admin-danger">*</span>
                  <span className="sr-only"> (bắt buộc)</span>
                </label>
                <Controller
                  name={name}
                  control={form.control}
                  render={({ field }) => (
                    <Input
                      {...field}
                      id={inputId}
                      className="portal-profile-input"
                      type={visible[name] ? 'text' : 'password'}
                      autoComplete={autoComplete}
                      maxLength={128}
                      required
                      readOnly={mutation.isPending}
                      placeholder={placeholder}
                      status={fieldError ? 'error' : undefined}
                      aria-invalid={Boolean(fieldError)}
                      aria-describedby={describedBy || undefined}
                      suffix={
                        <button
                          type="button"
                          className="portal-profile-eye-btn"
                          aria-label={`${visible[name] ? 'Ẩn' : 'Hiện'} ${label.toLowerCase()}`}
                          onClick={() => setVisible((prev) => ({ ...prev, [name]: !prev[name] }))}
                        >
                          {visible[name] ? (
                            <EyeInvisibleOutlined aria-hidden="true" />
                          ) : (
                            <EyeOutlined aria-hidden="true" />
                          )}
                        </button>
                      }
                    />
                  )}
                />

                {name === 'newPassword' && (
                  <p id={hintId} className="text-xs text-admin-muted m-0">
                    Mật khẩu có từ 8 đến 128 ký tự và không được chỉ chứa khoảng trắng.
                  </p>
                )}

                {fieldError && (
                  <p id={`${inputId}-error`} role="alert" className="text-xs font-medium text-admin-danger m-0">
                    {fieldError.message}
                  </p>
                )}
              </div>
            )
          })}
        </div>

        {mutation.isError && <Alert type="error" showIcon title={errorMessage(mutation.error)} />}

        <div className="pt-4 border-t border-admin-border flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-admin-muted m-0 flex items-center gap-1.5">
            <LockOutlined aria-hidden="true" />
            <span>Sau khi đổi mật khẩu, phiên làm việc sẽ kết thúc để đăng nhập lại.</span>
          </p>
          <Button
            htmlType="submit"
            type="primary"
            loading={mutation.isPending}
            disabled={!form.formState.isDirty}
            className="portal-profile-submit-btn !min-h-[44px] !px-5 !rounded-[10px] !font-semibold"
          >
            Cập nhật mật khẩu
          </Button>
        </div>
      </form>

      {/* Card 2: Phiên làm việc & Bảo mật truy cập */}
      <section className="console-card p-5 sm:p-6 flex flex-col gap-4" aria-labelledby="portal-session-title">
        <div className="flex flex-col gap-1 pb-3 border-b border-admin-border">
          <h3 id="portal-session-title" className="portal-profile-subcard-title">
            Trạng thái xác thực &amp; Đăng xuất
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-[10px] border border-admin-border bg-admin-surface-soft p-3.5 flex flex-col gap-1">
            <span className="text-admin-muted font-medium">Xác minh email</span>
            <span className="font-semibold text-admin-ink flex items-center gap-1.5">
              <SafetyCertificateOutlined
                aria-hidden="true"
                className={user.emailVerified ? 'text-admin-success' : 'text-admin-warning-ink'}
              />
              <span>{user.emailVerified ? 'Email đã được xác minh' : 'Email chưa xác minh'}</span>
            </span>
          </div>
          <div className="rounded-[10px] border border-admin-border bg-admin-surface-soft p-3.5 flex flex-col gap-1">
            <span className="text-admin-muted font-medium">Vai trò truy cập hiện tại</span>
            <span className="font-semibold text-admin-ink">
              {user.roles.map((role) => formatRoleLabel(role)).join(', ')}
            </span>
          </div>
        </div>

        <div className="rounded-[12px] border border-admin-danger-border bg-admin-danger-soft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-admin-danger-ink">Kết thúc phiên làm việc hiện tại</span>
            <span className="text-xs text-admin-danger-ink/85">
              Đăng xuất an toàn khỏi trình duyệt này nếu bạn đang dùng thiết bị dùng chung.
            </span>
          </div>
          <Button
            htmlType="button"
            danger
            icon={<LogoutOutlined aria-hidden="true" />}
            loading={isLoggingOut}
            onClick={onLogout}
            className="!min-h-[44px] !rounded-[10px] !font-semibold shrink-0"
          >
            Đăng xuất khỏi phiên này
          </Button>
        </div>
      </section>
    </div>
  )
}
