import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { ApiError, api, getToken, setToken, type LoginResponse, type Workspace } from './api.ts'
import { toISO } from './lib/format.ts'
import type { Account, Gym, Member, PayMethod, Payment, Session } from './types.ts'

const REMIND_KEY = 'control-gym-reminders'

type FirstPayment = { amount: number; method: PayMethod; paidAt: string; cycleDays: number }
type MemberInput = { id?: string; gymId: string; name: string; phone: string; payment?: FirstPayment | null }
type PaymentInput = { gymId: string; memberId: string; amount: number; method: PayMethod; paidAt: string; cycleDays: number }
type Access = { username: string; password: string }

type Remote = {
  gyms: Gym[]
  members: Member[]
  payments: Payment[]
  accounts: Account[]
  session: Session | null
}

type AppState = Remote & {
  ready: boolean
  toast: string | null
  signIn: (email: string, password: string) => Promise<Session>
  logout: () => void
  saveGym: (gym: Gym, access: Access) => Promise<void>
  deleteGym: (id: string) => Promise<void>
  saveMember: (input: MemberInput) => Promise<void>
  setMemberActive: (id: string, active: boolean) => Promise<void>
  addPayment: (input: PaymentInput) => Promise<Payment>
  markReminded: (id: string) => void
}

const EMPTY: Remote = { gyms: [], members: [], payments: [], accounts: [], session: null }

const Ctx = createContext<AppState | null>(null)

function loadReminders(): Record<string, string> {
  try {
    const raw = localStorage.getItem(REMIND_KEY)
    const data = raw ? (JSON.parse(raw) as Record<string, string>) : {}
    return data && typeof data === 'object' ? data : {}
  } catch {
    return {}
  }
}

function saveReminders(reminders: Record<string, string>) {
  localStorage.setItem(REMIND_KEY, JSON.stringify(reminders))
}

function applyWorkspace(workspace: Workspace, session: Session | null): Remote {
  const reminders = loadReminders()
  return {
    session,
    gyms: workspace.gyms.map((gym) => ({ ...gym, cycleDays: 30 })),
    members: workspace.members.map((member) =>
      reminders[member.id] ? { ...member, remindedOn: reminders[member.id] } : member,
    ),
    payments: workspace.payments,
    accounts: workspace.staff.map((item) => ({
      id: item.id,
      username: item.email,
      password: '',
      name: item.name,
      role: 'gym' as const,
      gymId: item.gymId,
    })),
  }
}

function gymBody(gym: Gym) {
  return {
    name: gym.name,
    city: gym.city,
    phone: gym.phone,
    logo: gym.logo,
    accent: gym.accent,
    currency: gym.currency,
    alertDays: gym.alertDays,
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Remote>(EMPTY)
  const [ready, setReady] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const timer = useRef<number | null>(null)

  const flash = useCallback((message: string) => {
    setToast(message)
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  const dropSession = useCallback(() => {
    setToken(null)
    setData(EMPTY)
  }, [])

  function fail(error: unknown, notify = true): never {
    if (error instanceof ApiError && error.status === 401) dropSession()
    const message = error instanceof Error ? error.message : 'No se pudo completar'
    if (notify) flash(message)
    throw error instanceof Error ? error : new Error(message)
  }

  const pull = useCallback(
    async (session: Session) => {
      const workspace = await api<Workspace>('/gyms/workspace')
      setData(applyWorkspace(workspace, session))
    },
    [],
  )

  useEffect(() => {
    const token = getToken()
    if (!token) {
      setReady(true)
      return
    }
    let cancel = false
    void (async () => {
      try {
        const me = await api<LoginResponse['user']>('/auth/me')
        const workspace = await api<Workspace>('/gyms/workspace')
        if (cancel) return
        setData(applyWorkspace(workspace, { role: me.role, name: me.name, gymId: me.gymId }))
      } catch {
        if (!cancel) dropSession()
      } finally {
        if (!cancel) setReady(true)
      }
    })()
    return () => {
      cancel = true
    }
  }, [dropSession])

  const signIn = async (email: string, password: string): Promise<Session> => {
    try {
      const result = await api<LoginResponse>(
        '/auth/login',
        { method: 'POST', body: JSON.stringify({ email: email.trim().toLowerCase(), password }) },
        false,
      )
      setToken(result.token)
      const session: Session = {
        role: result.user.role,
        name: result.user.name,
        gymId: result.user.gymId,
      }
      await pull(session)
      return session
    } catch (error) {
      setToken(null)
      fail(error, false)
    }
  }

  const logout = () => dropSession()

  const saveGym = async (gym: Gym, access: Access) => {
    const session = data.session
    if (!session) fail(new Error('Inicia sesión'))
    const email = access.username.trim().toLowerCase()
    const isNew = gym.id === 'new' || !data.gyms.some((item) => item.id === gym.id)
    let savedId = gym.id
    try {
      const saved = isNew
        ? await api<Gym>('/gyms', { method: 'POST', body: JSON.stringify(gymBody(gym)) })
        : await api<Gym>(`/gyms/${gym.id}`, { method: 'PATCH', body: JSON.stringify(gymBody(gym)) })
      savedId = saved.id
      const current = data.accounts.find((item) => item.role === 'gym' && item.gymId === saved.id)
      const emailChanged = current?.username !== email
      if (!current || access.password || emailChanged) {
        await api(`/gyms/${saved.id}/staff`, {
          method: 'POST',
          body: JSON.stringify({ name: gym.name.trim(), email, password: access.password }),
        })
      }
    } catch (error) {
      if (isNew && savedId !== 'new') {
        await api(`/gyms/${savedId}`, { method: 'DELETE' }).catch(() => undefined)
      }
      fail(error)
    }
    try {
      await pull(session)
      flash('Gimnasio guardado')
    } catch (error) {
      fail(error)
    }
  }

  const deleteGym = async (id: string) => {
    const session = data.session
    if (!session) fail(new Error('Inicia sesión'))
    try {
      await api(`/gyms/${id}`, { method: 'DELETE' })
      await pull(session)
      flash('Gimnasio eliminado')
    } catch (error) {
      fail(error)
    }
  }

  const saveMember = async (input: MemberInput) => {
    const name = input.name.trim().replace(/\s+/g, ' ')
    const phone = input.phone.trim()
    try {
      if (input.id) {
        const member = await api<Member>(`/gyms/${input.gymId}/members/${input.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ name, phone }),
        })
        setData((prev) => ({
          ...prev,
          members: prev.members.map((item) =>
            item.id === member.id ? { ...member, remindedOn: item.remindedOn } : item,
          ),
        }))
        flash('Persona actualizada')
        return
      }
      const created = await api<{ member: Member; payment: Payment | null }>(`/gyms/${input.gymId}/members`, {
        method: 'POST',
        body: JSON.stringify({
          name,
          phone,
          payment: input.payment ?? null,
        }),
      })
      setData((prev) => ({
        ...prev,
        members: [created.member, ...prev.members.filter((item) => item.id !== created.member.id)],
        payments: created.payment
          ? [created.payment, ...prev.payments.filter((item) => item.id !== created.payment?.id)]
          : prev.payments,
      }))
      flash(created.payment ? 'Persona y pago registrados' : 'Persona creada')
    } catch (error) {
      fail(error)
    }
  }

  const setMemberActive = async (id: string, active: boolean) => {
    const member = data.members.find((item) => item.id === id)
    if (!member) fail(new Error('No encontramos a esa persona'))
    try {
      const saved = await api<Member>(`/gyms/${member.gymId}/members/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active }),
      })
      setData((prev) => ({
        ...prev,
        members: prev.members.map((item) =>
          item.id === saved.id ? { ...saved, remindedOn: item.remindedOn } : item,
        ),
      }))
      flash(active ? 'Persona activada' : 'Persona dada de baja')
    } catch (error) {
      fail(error)
    }
  }

  const addPayment = async (input: PaymentInput): Promise<Payment> => {
    try {
      const payment = await api<Payment>(`/gyms/${input.gymId}/payments`, {
        method: 'POST',
        body: JSON.stringify(input),
      })
      setData((prev) => ({
        ...prev,
        payments: [payment, ...prev.payments.filter((item) => item.id !== payment.id)],
      }))
      return payment
    } catch (error) {
      fail(error)
    }
  }

  const markReminded = (id: string) => {
    const today = toISO(new Date())
    const reminders = loadReminders()
    reminders[id] = today
    saveReminders(reminders)
    setData((prev) => ({
      ...prev,
      members: prev.members.map((member) => (member.id === id ? { ...member, remindedOn: today } : member)),
    }))
  }

  const value: AppState = {
    ...data,
    ready,
    toast,
    signIn,
    logout,
    saveGym,
    deleteGym,
    saveMember,
    setMemberActive,
    addPayment,
    markReminded,
  }

  return (
    <Ctx.Provider value={value}>
      {children}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </Ctx.Provider>
  )
}

export function useApp() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useApp fuera del proveedor')
  return ctx
}
