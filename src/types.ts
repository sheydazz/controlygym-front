export type PayMethod = 'efectivo' | 'transferencia'

export type Gym = {
  id: string
  name: string
  city: string
  phone: string
  logo: string | null
  accent: string
  currency: string
  cycleDays: number
  alertDays: number
  createdAt: string
}

export type Member = {
  id: string
  gymId: string
  name: string
  phone: string
  active: boolean
  createdAt: string
  remindedOn?: string | null
}

export type Payment = {
  id: string
  gymId: string
  memberId: string
  amount: number
  method: PayMethod
  paidAt: string
  periodStart: string
  periodEnd: string
  createdAt: string
}

export type Session = {
  role: 'super' | 'gym'
  name: string
  gymId: string | null
}

export type Account = {
  id: string
  username: string
  password: string
  name: string
  role: 'super' | 'gym'
  gymId: string | null
}

export type Data = {
  gyms: Gym[]
  members: Member[]
  payments: Payment[]
  accounts: Account[]
  session: Session | null
}

export const CURRENCIES = [
  { id: 'COP', label: 'COP · Peso colombiano' },
  { id: 'MXN', label: 'MXN · Peso mexicano' },
  { id: 'PEN', label: 'PEN · Sol' },
  { id: 'USD', label: 'USD · Dólar' },
  { id: 'EUR', label: 'EUR · Euro' },
] as const
