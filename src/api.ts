import type { Gym, Member, Payment, Session } from './types.ts'

const TOKEN_KEY = 'control-gym-token'

export type Workspace = {
  gyms: Array<Omit<Gym, 'cycleDays'>>
  members: Member[]
  payments: Payment[]
  staff: Array<{ id: string; name: string; email: string; gymId: string }>
}

export type LoginResponse = {
  token: string
  user: { id: string; name: string; role: Session['role']; gymId: string | null }
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function apiBase() {
  const raw = import.meta.env.VITE_API_URL?.trim() || 'http://localhost:3000'
  return raw.replace(/\/$/, '')
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export async function api<T>(path: string, init: RequestInit = {}, auth = true): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (auth) {
    const token = getToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${apiBase()}${path}`, { ...init, headers })
  } catch {
    throw new ApiError(0, 'No hay conexión con el servidor.')
  }

  if (response.status === 204) return undefined as T
  const text = await response.text()
  let body: { message?: string | string[] } | null = null
  if (text) {
    try {
      body = JSON.parse(text) as { message?: string | string[] }
    } catch {
      body = null
    }
  }
  if (!response.ok) {
    const raw = body?.message
    const message = Array.isArray(raw) ? raw[0] : raw
    throw new ApiError(response.status, message || 'No se pudo completar')
  }
  return body as T
}
