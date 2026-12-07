import type { ClipboardEvent, FormEvent, KeyboardEvent } from 'react'

function isAllowedControlKey(event: KeyboardEvent<HTMLInputElement>): boolean {
  return event.ctrlKey || event.metaKey || event.altKey || event.key.length > 1
}

function selectionIncludesIndex(input: HTMLInputElement, index: number): boolean {
  const start = input.selectionStart ?? 0
  const end = input.selectionEnd ?? 0
  return start <= index && end > index
}

export function sanitizePhoneInput(value: string, options?: { allowPlus?: boolean }): string {
  const allowPlus = options?.allowPlus ?? true
  if (!allowPlus) return value.replace(/\D+/g, '')
  const trimmedStart = value.trimStart()
  const hasLeadingPlus = trimmedStart.startsWith('+')
  const digits = value.replace(/\D+/g, '')
  return hasLeadingPlus ? `+${digits}` : digits
}

export function sanitizeIntegerInput(value: string): string {
  return value.replace(/\D+/g, '')
}

export function sanitizeDecimalInput(value: string, options?: { allowNegative?: boolean }): string {
  const allowNegative = options?.allowNegative ?? false
  const trimmedStart = value.trimStart()
  const hasLeadingMinus = allowNegative && trimmedStart.startsWith('-')
  let seenDot = false
  let result = ''
  for (const ch of value) {
    if (ch >= '0' && ch <= '9') {
      result += ch
    } else if (ch === '.' && !seenDot) {
      seenDot = true
      result += '.'
    }
  }
  return hasLeadingMinus ? `-${result}` : result
}

export function sanitizeTimeInput(value: string): string {
  let seenColon = false
  let result = ''
  for (const ch of value) {
    if (ch >= '0' && ch <= '9') {
      result += ch
    } else if (ch === ':' && !seenColon) {
      seenColon = true
      result += ':'
    }
    if (result.length >= 5) break
  }
  return result
}

export function blockNonPhoneKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
  if (isAllowedControlKey(event)) return
  if (/^[0-9]$/.test(event.key)) return
  if (event.key === '+') {
    const input = event.currentTarget
    const atStart = (input.selectionStart ?? 0) === 0
    const plusIndex = input.value.indexOf('+')
    if (atStart && (plusIndex === -1 || selectionIncludesIndex(input, plusIndex))) return
  }
  event.preventDefault()
}

export function blockNonIntegerKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
  if (isAllowedControlKey(event)) return
  if (/^[0-9]$/.test(event.key)) return
  event.preventDefault()
}

export function blockNonDecimalKeyDown(
  event: KeyboardEvent<HTMLInputElement>,
  options?: { allowNegative?: boolean },
): void {
  if (isAllowedControlKey(event)) return
  if (/^[0-9]$/.test(event.key)) return
  const input = event.currentTarget
  if (event.key === '.') {
    const dotIndex = input.value.indexOf('.')
    if (dotIndex === -1 || selectionIncludesIndex(input, dotIndex)) return
  }
  if (event.key === '-' && options?.allowNegative) {
    const atStart = (input.selectionStart ?? 0) === 0
    const minusIndex = input.value.indexOf('-')
    if (atStart && (minusIndex === -1 || selectionIncludesIndex(input, minusIndex))) return
  }
  event.preventDefault()
}

export function blockNonTimeKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
  if (isAllowedControlKey(event)) return
  if (/^[0-9]$/.test(event.key)) return
  if (event.key === ':') {
    const input = event.currentTarget
    const colonIndex = input.value.indexOf(':')
    if (colonIndex === -1 || selectionIncludesIndex(input, colonIndex)) return
  }
  event.preventDefault()
}

export function blockInvalidIntegerPaste(
  event: ClipboardEvent<HTMLInputElement>,
  options?: { allowCommas?: boolean },
): void {
  const text = event.clipboardData.getData('text').trim()
  const pattern = options?.allowCommas ? /^[0-9,\s]+$/ : /^[0-9]+$/
  if (!pattern.test(text) || !/\d/.test(text)) {
    event.preventDefault()
  }
}

export function blockInvalidDecimalPaste(
  event: ClipboardEvent<HTMLInputElement>,
  options?: { allowNegative?: boolean },
): void {
  const text = event.clipboardData.getData('text').trim()
  const pattern = options?.allowNegative ? /^-?\d*\.?\d*$/ : /^\d*\.?\d*$/
  if (!pattern.test(text) || !/\d/.test(text)) {
    event.preventDefault()
  }
}

export function sanitizeInputEvent(
  event: FormEvent<HTMLInputElement>,
  sanitizer: (value: string) => string,
): void {
  const input = event.currentTarget
  const raw = input.value
  const sanitized = sanitizer(raw)
  if (sanitized === raw) return
  const cursor = input.selectionStart
  input.value = sanitized
  if (cursor !== null && typeof input.setSelectionRange === 'function') {
    const removedBeforeCursor = raw.slice(0, cursor).length - sanitizer(raw.slice(0, cursor)).length
    const nextCursor = Math.max(0, Math.min(sanitized.length, cursor - removedBeforeCursor))
    input.setSelectionRange(nextCursor, nextCursor)
  }
}

export function parseIntegerInputNumber(displayValue: string | undefined): number {
  const digits = sanitizeIntegerInput(displayValue ?? '')
  return digits ? Number(digits) : (null as unknown as number)
}
