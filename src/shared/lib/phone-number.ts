import { z } from 'zod'

export const PHONE_COUNTRY_CODES = [
  { value: '+84', label: '+84 VN' },
  { value: '+1', label: '+1 US' },
  { value: '+82', label: '+82 KR' },
  { value: '+81', label: '+81 JP' },
  { value: '', label: 'Khác' },
] as const

export function normalizePhoneNumber(raw: string): string {
  const value = raw.trim()
  if (!value) throw new Error('Vui lòng nhập số điện thoại.')
  if (raw.length > 30 || !/^[+0-9 ().-]+$/.test(value)) {
    throw new Error('Số điện thoại chỉ được chứa chữ số, mã quốc gia và dấu phân cách thông thường.')
  }
  let phone = value.replace(/[ ().-]/g, '')
  if (phone.startsWith('00')) phone = '+' + phone.slice(2)
  else if (phone.startsWith('0')) phone = '+84' + phone.slice(1)
  else if (/^[35789][0-9]{8}$/.test(phone)) phone = '+84' + phone
  else if (/^84[0-9]+$/.test(phone)) phone = '+' + phone

  for (const prefix of ['+84', '+82', '+81']) {
    if (phone.startsWith(prefix + '0')) phone = prefix + phone.slice(prefix.length + 1)
  }
  if (!/^\+[1-9][0-9]{7,14}$/.test(phone)) {
    throw new Error('Nhập đầy đủ số điện thoại; số nước ngoài cần có mã quốc gia, ví dụ +1.')
  }
  if (phone.startsWith('+84') && !/^\+84(?:[35789][0-9]{8}|2[0-9]{9})$/.test(phone)) {
    throw new Error('Số Việt Nam cần 10 chữ số, bắt đầu bằng 03, 05, 07, 08, 09; số cố định bắt đầu bằng 02 và có 11 chữ số.')
  }
  if (phone.startsWith('+1') && !/^\+1[2-9][0-9]{2}[2-9][0-9]{6}$/.test(phone)) {
    throw new Error('Số thuộc mã +1 cần 10 chữ số sau mã quốc gia và đầu số hợp lệ.')
  }
  if (phone.startsWith('+82') && !/^\+82[1-9][0-9]{7,9}$/.test(phone)) {
    throw new Error('Số Hàn Quốc cần 8–10 chữ số sau mã +82, bỏ số 0 đầu.')
  }
  if (phone.startsWith('+81') && !/^\+81[1-9][0-9]{8,9}$/.test(phone)) {
    throw new Error('Số Nhật Bản cần 9–10 chữ số sau mã +81, bỏ số 0 đầu.')
  }
  return phone
}

export const phoneNumberSchema = z.string().transform((value, context) => {
  try {
    return normalizePhoneNumber(value)
  } catch (error) {
    context.addIssue({ code: 'custom', message: (error as Error).message })
    return z.NEVER
  }
})

export function splitPhoneNumber(value: string): { prefix: string; number: string } {
  const international = value.startsWith('00') ? '+' + value.slice(2) : value
  const code = PHONE_COUNTRY_CODES.find(code => code.value && international.startsWith(code.value))
  if (code) return { prefix: code.value, number: international.slice(code.value.length) }
  return { prefix: international.startsWith('+') ? '' : '+84', number: international }
}

export function combinePhoneNumber(prefix: string, number: string): string {
  if (number.trim().startsWith('+') || number.trim().startsWith('00')) return number
  if (!prefix) return '+' + number
  if (prefix === '+84' && /^84[0-9]{9,10}$/.test(number)) return '+' + number
  return prefix + number
}
