import { describe, expect, it } from 'vitest'
import {
  changePasswordRequestSchema,
  loginRequestSchema,
  registerRequestSchema,
  resetPasswordRequestSchema,
  profileRequestSchema,
} from './auth-contracts'

const workflows = [
  {
    name: 'registration',
    parse: (password: string) => registerRequestSchema.parse({
      email: 'user@example.com', fullName: 'Test User', phone: '0901234567', password,
    }).password,
  },
  {
    name: 'password reset',
    parse: (newPassword: string) => resetPasswordRequestSchema.parse({ token: 'reset-token', newPassword }).newPassword,
  },
  {
    name: 'password change',
    parse: (newPassword: string) => changePasswordRequestSchema.parse({ currentPassword: 'old', newPassword }).newPassword,
  },
]

describe.each(workflows)('$name password policy', ({ parse }) => {
  it.each(['abcdefgh', '12345678', 'a'.repeat(128), ' pass word '])('accepts allowed passwords without changing their value: %s', password => {
    expect(parse(password)).toBe(password)
  })

  it.each(['abcdefg', 'a'.repeat(129), ' '.repeat(8)])('rejects passwords outside the policy: %s', password => {
    expect(() => parse(password)).toThrow()
  })
})

it('keeps login compatible with existing shorter passwords', () => {
  expect(loginRequestSchema.parse({ email: 'user@example.com', password: 'old' }).password).toBe('old')
})

it.each(['123456789', '   ', '09abc12345678'])('rejects an invalid phone in registration and profile updates: %s', phone => {
  expect(registerRequestSchema.safeParse({ email: 'user@example.com', fullName: 'Test', phone, password: 'abcdefgh' }).success).toBe(false)
  expect(profileRequestSchema.safeParse({ fullName: 'Test', phone, expectedVersion: 1 }).success).toBe(false)
})
