import type { PayMethod } from '../types.ts'

export function parseISO(iso: string) {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, (month || 1) - 1, day || 1)
}

export function toISO(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function daysBetween(from: Date, to: Date) {
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate())
  return Math.round((b - a) / 86_400_000)
}

export function titleDate(date = new Date()) {
  const text = new Intl.DateTimeFormat('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function longDay(iso: string) {
  return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long' }).format(parseISO(iso))
}

export function mediumDay(iso: string) {
  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
    .format(parseISO(iso))
    .replace('.', '')
}

export function weekChip(date: Date) {
  const text = new Intl.DateTimeFormat('es-CO', { weekday: 'short' }).format(date).replace('.', '')
  return text.charAt(0).toUpperCase() + text.slice(1, 3)
}

export function monthShort(date: Date) {
  const text = new Intl.DateTimeFormat('es-CO', { month: 'short' }).format(date).replace('.', '')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function lastMonths(count: number, today = new Date()) {
  return Array.from({ length: count }, (_, index) => {
    return new Date(today.getFullYear(), today.getMonth() - (count - 1 - index), 1)
  })
}

export function inMonth(iso: string, day = new Date()) {
  const date = parseISO(iso)
  return date.getFullYear() === day.getFullYear() && date.getMonth() === day.getMonth()
}

export function sameMonth(iso: string, monthDate: Date) {
  const date = parseISO(iso)
  return date.getFullYear() === monthDate.getFullYear() && date.getMonth() === monthDate.getMonth()
}

export function money(amount: number, currency = 'COP') {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'COP' ? 0 : 2,
  }).format(amount)
}

export function currencySymbol(currency: string) {
  const part = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
  })
    .formatToParts(0)
    .find((item) => item.type === 'currency')
  return part?.value ?? '$'
}

export function digits(phone: string) {
  return phone.replace(/\D/g, '')
}

export function phoneLabel(phone: string) {
  const value = digits(phone)
  if (value.length === 10) return `${value.slice(0, 3)} ${value.slice(3, 6)} ${value.slice(6)}`
  return phone.trim()
}

export function norm(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name
}

function intlDigits(phone: string, currency: string) {
  let value = digits(phone)
  if (value.length === 10 && currency === 'COP') value = `57${value}`
  if (value.length === 10 && currency === 'MXN') value = `52${value}`
  return value
}

export function waHref(phone: string, text: string, currency = 'COP') {
  return `https://wa.me/${intlDigits(phone, currency)}?text=${encodeURIComponent(text)}`
}

export function telHref(phone: string, currency = 'COP') {
  return `tel:+${intlDigits(phone, currency)}`
}

export function reminderText(gymName: string, memberName: string, situation: string) {
  return `Hola ${firstName(memberName)}, te escribimos de ${gymName}. ${situation} ¿Nos confirmas para dejarte al día?`
}

export function receiptText(gymName: string, memberName: string, feeLabel: string, until: string) {
  return `Hola ${firstName(memberName)}, en ${gymName} registramos tu pago de ${feeLabel}. Quedas cubierto hasta el ${until}.`
}

export function methodLabel(method: PayMethod) {
  return method === 'transferencia' ? 'Transferencia' : 'Efectivo'
}
