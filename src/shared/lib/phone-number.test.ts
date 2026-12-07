import { describe, expect, it } from 'vitest'
import { combinePhoneNumber, normalizePhoneNumber, phoneNumberSchema, splitPhoneNumber } from './phone-number'

describe('phone normalization', () => {
  it.each([
    ['0912 345 678', '+84912345678'],
    ['912345678', '+84912345678'],
    ['84912345678', '+84912345678'],
    ['+84 0912-345-678', '+84912345678'],
    ['0084 912345678', '+84912345678'],
    ['024 3825 1234', '+842438251234'],
    ['+1 (202) 555-0123', '+12025550123'],
    ['+82 010-1234-5678', '+821012345678'],
    ['+81 090-1234-5678', '+819012345678'],
    ['+44 20 7946 0000', '+442079460000'],
  ])('normalizes %s without duplicating its country code', (input, expected) => {
    expect(normalizePhoneNumber(input)).toBe(expected)
    expect(phoneNumberSchema.parse(input)).toBe(expected)
  })

  it.each([
    '', '   ', '+84', '123456789', '+84123456789', '0123456789',
    '091234567', '09123456789', '09abc12345678', '0912_345678',
    '0912\t345678', '+84+84912345678', '+11234567890', '+1202555',
    '+820101234', '+819012', '+1234567890123456', '0'.repeat(31),
  ])('rejects incomplete numbers, invalid prefixes and unexpected characters: %s', input => {
    expect(phoneNumberSchema.safeParse(input).success).toBe(false)
  })
})

it.each(['', '0912345678'])('defaults to Vietnam for a local or empty value: %s', input => {
  expect(splitPhoneNumber(input)).toEqual({ prefix: '+84', number: input })
})

it('preserves international numbers and supports changing the selected country', () => {
  expect(splitPhoneNumber('+12025550123')).toEqual({ prefix: '+1', number: '2025550123' })
  expect(splitPhoneNumber('+442079460000')).toEqual({ prefix: '', number: '+442079460000' })
  expect(combinePhoneNumber('+1', '2025550123')).toBe('+12025550123')
  expect(combinePhoneNumber('+84', '+12025550123')).toBe('+12025550123')
  expect(combinePhoneNumber('+84', '84912345678')).toBe('+84912345678')
  expect(splitPhoneNumber(combinePhoneNumber('', ''))).toEqual({ prefix: '', number: '+' })
  expect(combinePhoneNumber('', '442079460000')).toBe('+442079460000')
})
