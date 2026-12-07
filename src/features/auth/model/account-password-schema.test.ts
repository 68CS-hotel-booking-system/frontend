import { describe, expect, it } from 'vitest'
import { accountPasswordSchema } from './account-password-schema'

const valid = { currentPassword: 'current password', newPassword: 'a new password with spaces', confirmPassword: 'a new password with spaces' }

describe('account password confirmation', () => {
  it('requires the confirmation to match and associates the error with that field', () => {
    const result = accountPasswordSchema.safeParse({ ...valid, confirmPassword: 'another new password' })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues).toContainEqual(expect.objectContaining({ path: ['confirmPassword'], message: 'Mật khẩu xác nhận không khớp.' }))
  })

  it('accepts eight characters without requiring uppercase or special characters', () => {
    expect(accountPasswordSchema.safeParse({ ...valid, newPassword: 'abcdefgh', confirmPassword: 'abcdefgh' }).success).toBe(true)
    expect(accountPasswordSchema.safeParse({ ...valid, newPassword: 'abcdefg', confirmPassword: 'abcdefg' }).success).toBe(false)
    expect(accountPasswordSchema.safeParse(valid).success).toBe(true)
  })
})
