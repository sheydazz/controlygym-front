import { addDays, daysBetween, parseISO, toISO } from './format.ts'
import type { Gym, Member, Payment } from '../types.ts'

export type PayState = 'sin_pago' | 'vencido' | 'hoy' | 'pronto' | 'aldia'

export type Coverage = {
  state: PayState
  days: number | null
  due: string | null
  last: Payment | null
}

export function latestPayment(payments: Payment[], memberId: string) {
  let best: Payment | null = null
  for (const payment of payments) {
    if (payment.memberId !== memberId) continue
    if (!best || payment.periodEnd > best.periodEnd) best = payment
  }
  return best
}

export function coverage(member: Member, gym: Gym, payments: Payment[], today = new Date()): Coverage {
  const last = latestPayment(payments, member.id)
  if (!last) return { state: 'sin_pago', days: null, due: null, last: null }
  const days = daysBetween(today, parseISO(last.periodEnd))
  let state: PayState = 'aldia'
  if (days < 0) state = 'vencido'
  else if (days === 0) state = 'hoy'
  else if (days <= gym.alertDays) state = 'pronto'
  return { state, days, due: last.periodEnd, last }
}

export function nextWindow(last: Payment | null, days: number, paidAt: string) {
  const paid = parseISO(paidAt)
  let start = paid
  if (last) {
    const end = parseISO(last.periodEnd)
    if (end >= paid) start = end
  }
  return {
    periodStart: toISO(start),
    periodEnd: toISO(addDays(start, days)),
  }
}

export function dueLabel(cov: Coverage) {
  if (cov.state === 'sin_pago' || cov.days == null) return 'Nunca ha pagado'
  if (cov.days === 0) return 'Vence hoy'
  if (cov.days === 1) return 'Vence mañana'
  if (cov.days > 1) return `Vence en ${cov.days} días`
  if (cov.days === -1) return 'Venció ayer'
  return `Venció hace ${Math.abs(cov.days)} días`
}

export function situationSentence(cov: Coverage) {
  if (cov.state === 'sin_pago' || cov.days == null) return 'Aún no registramos un pago de tu membresía.'
  if (cov.days === 0) return 'Tu pago vence hoy.'
  if (cov.days === 1) return 'Tu pago vence mañana.'
  if (cov.days > 1) return `Tu pago vence en ${cov.days} días.`
  if (cov.days === -1) return 'Tu pago venció ayer.'
  return `Tu pago venció hace ${Math.abs(cov.days)} días.`
}

export type MemberView = { member: Member; cov: Coverage }

export function views(gym: Gym, members: Member[], payments: Payment[], today = new Date()): MemberView[] {
  return members
    .filter((member) => member.gymId === gym.id)
    .map((member) => ({ member, cov: coverage(member, gym, payments, today) }))
}

export function splitViews(list: MemberView[]) {
  const active = list.filter((item) => item.member.active)
  const byDays = (a: MemberView, b: MemberView) => (a.cov.days ?? 0) - (b.cov.days ?? 0)
  return {
    hoy: active.filter((item) => item.cov.state === 'hoy'),
    pronto: active.filter((item) => item.cov.state === 'pronto').sort(byDays),
    due: active
      .filter((item) => item.cov.state === 'vencido' || item.cov.state === 'sin_pago')
      .sort((a, b) => (a.cov.days ?? -9999) - (b.cov.days ?? -9999)),
    ok: active.filter((item) => item.cov.state === 'aldia').sort(byDays),
  }
}
