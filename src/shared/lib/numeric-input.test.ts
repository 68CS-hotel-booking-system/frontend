import type { ClipboardEvent, KeyboardEvent } from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  blockInvalidDecimalPaste,
  blockInvalidIntegerPaste,
  blockNonDecimalKeyDown,
  blockNonIntegerKeyDown,
  blockNonPhoneKeyDown,
  blockNonTimeKeyDown,
  parseIntegerInputNumber,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
  sanitizePhoneInput,
  sanitizeTimeInput,
} from './numeric-input'

function keyEvent(
  key: string,
  options: {
    value?: string
    selectionStart?: number
    selectionEnd?: number
    ctrlKey?: boolean
    metaKey?: boolean
    altKey?: boolean
  } = {},
) {
  const preventDefault = vi.fn()
  const event = {
    key,
    ctrlKey: options.ctrlKey ?? false,
    metaKey: options.metaKey ?? false,
    altKey: options.altKey ?? false,
    currentTarget: {
      value: options.value ?? '',
      selectionStart: options.selectionStart ?? (options.value?.length ?? 0),
      selectionEnd: options.selectionEnd ?? (options.value?.length ?? 0),
    },
    preventDefault,
  } as unknown as KeyboardEvent<HTMLInputElement>
  return { event, preventDefault }
}

function pasteEvent(text: string) {
  const preventDefault = vi.fn()
  const event = {
    clipboardData: { getData: () => text },
    preventDefault,
  } as unknown as ClipboardEvent<HTMLInputElement>
  return { event, preventDefault }
}

describe('sanitizers', () => {
  it('sanitizes phone input keeping digits and at most one leading plus', () => {
    expect(sanitizePhoneInput('abc0912xyz')).toBe('0912')
    expect(sanitizePhoneInput('+84 912-345abc')).toBe('+84912345')
    expect(sanitizePhoneInput('++84+91')).toBe('+8491')
    expect(sanitizePhoneInput('091+23')).toBe('09123')
    expect(sanitizePhoneInput('+84912', { allowPlus: false })).toBe('84912')
  })

  it('sanitizes integer, decimal, and time inputs', () => {
    expect(sanitizeIntegerInput('12a3b.4')).toBe('1234')
    expect(sanitizeDecimalInput('-16.054abc.1', { allowNegative: true })).toBe('-16.0541')
    expect(sanitizeDecimalInput('-16.5e2', { allowNegative: false })).toBe('16.52')
    expect(sanitizeTimeInput('14a:00b')).toBe('14:00')
    expect(sanitizeTimeInput('14:00:99')).toBe('14:00')
  })

  it('parses integer values for InputNumber cleanly', () => {
    expect(parseIntegerInputNumber('1,500,000')).toBe(1500000)
    expect(parseIntegerInputNumber('abc')).toBeNull()
    expect(parseIntegerInputNumber(undefined)).toBeNull()
  })
})

describe('keyboard guards', () => {
  it('blocks letters and symbols on phone fields while allowing digits, leading +, and control keys', () => {
    for (const key of ['0', '9', 'Backspace', 'ArrowLeft', 'Tab']) {
      const { event, preventDefault } = keyEvent(key, { value: '091' })
      blockNonPhoneKeyDown(event)
      expect(preventDefault).not.toHaveBeenCalled()
    }
    const { event: pasteShortcut, preventDefault: pastePrevent } = keyEvent('v', { ctrlKey: true })
    blockNonPhoneKeyDown(pasteShortcut)
    expect(pastePrevent).not.toHaveBeenCalled()

    const { event: leadingPlus, preventDefault: plusPrevent } = keyEvent('+', { value: '091', selectionStart: 0, selectionEnd: 0 })
    blockNonPhoneKeyDown(leadingPlus)
    expect(plusPrevent).not.toHaveBeenCalled()

    for (const bad of ['a', 'Z', '-', ' ', '.', 'e']) {
      const { event, preventDefault } = keyEvent(bad, { value: '091' })
      blockNonPhoneKeyDown(event)
      expect(preventDefault).toHaveBeenCalledTimes(1)
    }

    const { event: middlePlus, preventDefault: middlePrevent } = keyEvent('+', { value: '+84', selectionStart: 3, selectionEnd: 3 })
    blockNonPhoneKeyDown(middlePlus)
    expect(middlePrevent).toHaveBeenCalledTimes(1)
  })

  it('blocks letters, e, +, -, . on integer fields', () => {
    const { event: digit, preventDefault: digitPrevent } = keyEvent('5', { value: '12' })
    blockNonIntegerKeyDown(digit)
    expect(digitPrevent).not.toHaveBeenCalled()

    for (const bad of ['a', 'e', 'E', '+', '-', '.', ',']) {
      const { event, preventDefault } = keyEvent(bad, { value: '12' })
      blockNonIntegerKeyDown(event)
      expect(preventDefault).toHaveBeenCalledTimes(1)
    }
  })

  it('allows single decimal point and optional leading minus on decimal fields', () => {
    const { event: dotOk, preventDefault: dotOkPrevent } = keyEvent('.', { value: '16' })
    blockNonDecimalKeyDown(dotOk)
    expect(dotOkPrevent).not.toHaveBeenCalled()

    const { event: dotDup, preventDefault: dotDupPrevent } = keyEvent('.', { value: '16.05' })
    blockNonDecimalKeyDown(dotDup)
    expect(dotDupPrevent).toHaveBeenCalledTimes(1)

    const { event: minusOk, preventDefault: minusOkPrevent } = keyEvent('-', { value: '16', selectionStart: 0, selectionEnd: 0 })
    blockNonDecimalKeyDown(minusOk, { allowNegative: true })
    expect(minusOkPrevent).not.toHaveBeenCalled()

    const { event: letterBad, preventDefault: letterPrevent } = keyEvent('e', { value: '16' })
    blockNonDecimalKeyDown(letterBad, { allowNegative: true })
    expect(letterPrevent).toHaveBeenCalledTimes(1)
  })

  it('allows digits and single colon on time fields', () => {
    const { event: colonOk, preventDefault: colonOkPrevent } = keyEvent(':', { value: '14' })
    blockNonTimeKeyDown(colonOk)
    expect(colonOkPrevent).not.toHaveBeenCalled()

    const { event: colonDup, preventDefault: colonDupPrevent } = keyEvent(':', { value: '14:00' })
    blockNonTimeKeyDown(colonDup)
    expect(colonDupPrevent).toHaveBeenCalledTimes(1)

    const { event: letter, preventDefault: letterPrevent } = keyEvent('a', { value: '14' })
    blockNonTimeKeyDown(letter)
    expect(letterPrevent).toHaveBeenCalledTimes(1)
  })
})

describe('paste guards', () => {
  it('blocks non-numeric paste on integer and decimal inputs', () => {
    const { event: intOk, preventDefault: intOkPrevent } = pasteEvent('150000')
    blockInvalidIntegerPaste(intOk)
    expect(intOkPrevent).not.toHaveBeenCalled()

    const { event: intCommas, preventDefault: intCommasPrevent } = pasteEvent('1,500,000')
    blockInvalidIntegerPaste(intCommas, { allowCommas: true })
    expect(intCommasPrevent).not.toHaveBeenCalled()

    const { event: intBad, preventDefault: intBadPrevent } = pasteEvent('123abc')
    blockInvalidIntegerPaste(intBad)
    expect(intBadPrevent).toHaveBeenCalledTimes(1)

    const { event: decOk, preventDefault: decOkPrevent } = pasteEvent('-16.054')
    blockInvalidDecimalPaste(decOk, { allowNegative: true })
    expect(decOkPrevent).not.toHaveBeenCalled()

    const { event: decBad, preventDefault: decBadPrevent } = pasteEvent('1e5')
    blockInvalidDecimalPaste(decBad, { allowNegative: true })
    expect(decBadPrevent).toHaveBeenCalledTimes(1)
  })
})
