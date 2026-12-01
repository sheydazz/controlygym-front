import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { PlatformMark } from '../components/BrandMark.tsx'
import { useAccent } from '../lib/color.ts'
import { useApp } from '../store.tsx'
import { Boot } from './Boot.tsx'

export function Login() {
  const { signIn, session, ready } = useApp()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  useAccent('#1C1C1C')

  useEffect(() => {
    document.title = 'Control Gym'
  }, [])

  if (!ready) return <Boot />
  if (session) {
    return <Navigate to={session.role === 'super' ? '/admin' : `/g/${session.gymId}`} replace />
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('Escribe correo y contraseña.')
      return
    }
    setPending(true)
    setError('')
    try {
      const next = await signIn(email, password)
      navigate(next.role === 'super' ? '/admin' : `/g/${next.gymId}`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo entrar.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="gate">
      <div className="gate-weights" aria-hidden="true">
        <Dumbbell className="gate-weight a" />
        <Dumbbell className="gate-weight b" />
      </div>
      <form className="gate-card" onSubmit={submit}>
        <div className="gate-brand">
          <PlatformMark size={44} />
          <h1>Control Gym</h1>
        </div>
        <label className="field">
          <span>Correo</span>
          <input
            type="email"
            value={email}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Contraseña</span>
          <input
            type="password"
            value={password}
            autoComplete="current-password"
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary btn-block" type="submit" disabled={pending}>
          {pending ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}

function Dumbbell({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 240 88" fill="none">
      <rect x="10" y="16" width="34" height="56" rx="10" />
      <rect x="40" y="24" width="18" height="40" rx="6" />
      <rect x="182" y="24" width="18" height="40" rx="6" />
      <rect x="196" y="16" width="34" height="56" rx="10" />
      <path d="M58 44h124" />
    </svg>
  )
}
