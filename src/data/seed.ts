import { addDays, toISO } from '../lib/format.ts'
import type { Account, Data, Gym, Member, PayMethod, Payment } from '../types.ts'

type Row = {
  name: string
  phone: string
  dueIn: number | null
  days?: number
  depth?: number
  active?: boolean
}

const METHODS: PayMethod[] = ['efectivo', 'transferencia']

export function seed(): Data {
  const today = new Date()
  const gyms: Gym[] = [
    {
      id: 'g-atlas',
      name: 'Atlas Fitness',
      city: 'Bogotá',
      phone: '3015550101',
      logo: null,
      accent: '#1F4D3E',
      currency: 'COP',
      cycleDays: 30,
      alertDays: 5,
      createdAt: addDays(today, -240).toISOString(),
    },
    {
      id: 'g-norte',
      name: 'Norte Box',
      city: 'Medellín',
      phone: '3025550144',
      logo: null,
      accent: '#8E3D2F',
      currency: 'COP',
      cycleDays: 30,
      alertDays: 7,
      createdAt: addDays(today, -180).toISOString(),
    },
    {
      id: 'g-lumen',
      name: 'Studio Lumen',
      city: 'Cali',
      phone: '3045550190',
      logo: null,
      accent: '#243E73',
      currency: 'COP',
      cycleDays: 15,
      alertDays: 3,
      createdAt: addDays(today, -90).toISOString(),
    },
  ]

  const members: Member[] = []
  const payments: Payment[] = []
  let n = 0

  function add(gymId: string, amount: number, row: Row) {
    n += 1
    const days = row.days ?? 30
    const id = `m-${gymId}-${n}`
    members.push({
      id,
      gymId,
      name: row.name,
      phone: row.phone,
      active: row.active !== false,
      createdAt: addDays(today, -120).toISOString(),
    })
    if (row.dueIn == null) return
    const depth = row.depth ?? 2
    for (let i = 0; i < depth; i += 1) {
      const end = addDays(today, row.dueIn - days * i)
      const start = addDays(end, -days)
      payments.push({
        id: `p-${id}-${i}`,
        gymId,
        memberId: id,
        amount,
        method: METHODS[(n + i) % METHODS.length],
        paidAt: toISO(start),
        periodStart: toISO(start),
        periodEnd: toISO(end),
        createdAt: start.toISOString(),
      })
    }
  }

  const atlas: Row[] = [
    { name: 'Camila Ríos', phone: '3105550101', dueIn: 0, days: 7, depth: 2 },
    { name: 'Andrés Peña', phone: '3115550102', dueIn: 0, depth: 1 },
    { name: 'Natalia Vega', phone: '3125550103', dueIn: 1, days: 15, depth: 2 },
    { name: 'Laura Méndez', phone: '3135550104', dueIn: 2, depth: 2 },
    { name: 'Juan Esteban Díaz', phone: '3155550105', dueIn: 5, depth: 3 },
    { name: 'Julián Herrera', phone: '3165550106', dueIn: -1, depth: 2 },
    { name: 'Valentina Cruz', phone: '3175550107', dueIn: -3, depth: 2 },
    { name: 'Mateo López', phone: '3185550108', dueIn: -10, depth: 1 },
    { name: 'Diana Castro', phone: '3195550109', dueIn: null },
    { name: 'Sara Gil', phone: '3205550110', dueIn: 18, depth: 3 },
    { name: 'Pablo Suárez', phone: '3215550111', dueIn: 12, depth: 2 },
    { name: 'Felipe Mora', phone: '3225550112', dueIn: 24, depth: 2 },
    { name: 'Helena Ruiz', phone: '3235550113', dueIn: -40, depth: 1, active: false },
  ]
  for (const row of atlas) add('g-atlas', 120_000, row)

  const norte: Row[] = [
    { name: 'Carolina Mejía', phone: '3245550201', dueIn: 0, days: 15, depth: 2 },
    { name: 'Santiago Restrepo', phone: '3255550202', dueIn: 3, depth: 2 },
    { name: 'Mariana Ospina', phone: '3005550203', dueIn: -2, depth: 2 },
    { name: 'Daniel Cano', phone: '3015550204', dueIn: 20, depth: 3 },
    { name: 'Lucía Herrera', phone: '3025550205', dueIn: null },
    { name: 'Tomás Aguirre', phone: '3045550206', dueIn: 6, depth: 2 },
    { name: 'Elena Pardo', phone: '3055550207', dueIn: -6, depth: 1 },
  ]
  for (const row of norte) add('g-norte', 150_000, row)

  const lumen: Row[] = [
    { name: 'Isabel Duarte', phone: '3065550301', dueIn: 0, days: 15, depth: 2 },
    { name: 'Ricardo Salas', phone: '3075550302', dueIn: 2, days: 15, depth: 2 },
    { name: 'Martina León', phone: '3085550303', dueIn: -4, days: 15, depth: 2 },
    { name: 'Emilio Castaño', phone: '3095550304', dueIn: 9, days: 15, depth: 3 },
    { name: 'Renata Gil', phone: '3145550305', dueIn: 14, days: 15, depth: 2 },
  ]
  for (const row of lumen) add('g-lumen', 180_000, row)

  const accounts: Account[] = [
    { id: 'u-admin', username: 'admin', password: 'admin1234', name: 'Admin', role: 'super', gymId: null },
    { id: 'u-atlas', username: 'atlas', password: 'atlas1234', name: 'Ana García', role: 'gym', gymId: 'g-atlas' },
    { id: 'u-norte', username: 'norte', password: 'norte1234', name: 'Norte Box', role: 'gym', gymId: 'g-norte' },
    { id: 'u-lumen', username: 'lumen', password: 'lumen1234', name: 'Studio Lumen', role: 'gym', gymId: 'g-lumen' },
  ]

  return { gyms, members, payments, accounts, session: null }
}
