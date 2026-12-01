import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandMark, PlatformMark } from '../components/BrandMark.tsx'
import { Empty, Icon, Modal, SearchBox } from '../components/ui.tsx'
import { ACCENTS, accentVars, readableOn, safeHex, useAccent } from '../lib/color.ts'
import { inMonth, money, norm } from '../lib/format.ts'
import { readLogo } from '../lib/logo.ts'
import { splitViews, views } from '../lib/status.ts'
import { useApp } from '../store.tsx'
import { CURRENCIES, type Gym } from '../types.ts'

function blankGym(): Gym {
  return {
    id: 'new',
    name: '',
    city: '',
    phone: '',
    logo: null,
    accent: '#1F4D3E',
    currency: 'COP',
    cycleDays: 30,
    alertDays: 5,
    createdAt: new Date().toISOString(),
  }
}

export function Admin() {
  const { gyms, members, payments, session, logout, saveGym, deleteGym } = useApp()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState<Gym | null>(null)
  const [drop, setDrop] = useState<Gym | null>(null)
  const [dropping, setDropping] = useState(false)
  useAccent('#1C1C1C')

  useEffect(() => {
    document.title = 'Super admin · Control Gym'
  }, [])

  const currencies = new Set(gyms.map((gym) => gym.currency))
  const monthPays = payments.filter((payment) => inMonth(payment.paidAt))
  const monthTotal = monthPays.reduce((sum, payment) => sum + payment.amount, 0)
  const shown = gyms
    .filter((gym) => norm(`${gym.name} ${gym.city}`).includes(norm(query)))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))

  function exit() {
    logout()
    navigate('/')
  }

  return (
    <div className="admin">
      <header className="topbar">
        <div className="topbar-brand">
          <PlatformMark size={36} />
          <div>
            <strong>Control Gym</strong>
            <small>Super admin</small>
          </div>
        </div>
        <div className="topbar-actions">
          <span className="who">{session?.name}</span>
          <button type="button" className="icon-btn" onClick={exit} aria-label="Salir">
            <Icon name="out" />
          </button>
        </div>
      </header>
      <div className="content">
        <div className="page-head">
          <div>
            <p className="kicker">Plataforma</p>
            <h1 className="page-title">Gimnasios</h1>
            <p className="lede">Cada uno con su logo, su color y su forma de cobrar.</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setDraft(blankGym())}>
            <Icon name="plus" size={16} />
            Nuevo gimnasio
          </button>
        </div>
        <div className="kpis">
          <article className="kpi">
            <span>Gimnasios</span>
            <strong>{gyms.length}</strong>
          </article>
          <article className="kpi">
            <span>Personas activas</span>
            <strong>{members.filter((member) => member.active).length}</strong>
          </article>
          <article className="kpi">
            <span>Recaudo del mes</span>
            <strong>
              {currencies.size <= 1
                ? money(monthTotal, gyms[0]?.currency ?? 'COP')
                : monthPays.length}
            </strong>
            {currencies.size > 1 && <em>pagos, monedas distintas</em>}
          </article>
        </div>
        <div className="toolbar">
          <SearchBox value={query} onChange={setQuery} placeholder="Buscar gimnasio" />
        </div>
        {shown.length === 0 ? (
          <Empty
            title={query ? 'Ningún gimnasio coincide' : 'Todavía no hay gimnasios'}
            text={query ? 'Prueba con otro nombre.' : 'Crea el primero y define cómo se va a ver.'}
            action={
              !query && (
                <button type="button" className="btn btn-primary" onClick={() => setDraft(blankGym())}>
                  Nuevo gimnasio
                </button>
              )
            }
          />
        ) : (
          <div className="gym-grid">
            {shown.map((gym) => {
              const list = views(gym, members, payments)
              const parts = splitViews(list)
              const activeCount = list.filter((item) => item.member.active).length
              return (
                <article key={gym.id} className="gym-card" style={{ '--card-accent': gym.accent } as CSSProperties}>
                  <div className="gym-id">
                    <span style={accentVars(gym.accent) as CSSProperties}>
                      <BrandMark gym={gym} size={48} />
                    </span>
                    <div>
                      <strong>{gym.name}</strong>
                      <small>{gym.city || 'Sin ciudad'}</small>
                    </div>
                  </div>
                  <div className="gym-stats">
                    <span>{activeCount} activas</span>
                  </div>
                  {parts.due.length > 0 && (
                    <span className="pill pill-vencido">
                      <i />
                      {parts.due.length === 1 ? '1 vencido' : `${parts.due.length} vencidos`}
                    </span>
                  )}
                  <div className="card-actions">
                    <Link className="btn btn-primary" to={`/g/${gym.id}`} style={{ background: gym.accent, color: readableOn(gym.accent) }}>
                      Entrar
                    </Link>
                    <button type="button" className="btn btn-ghost" onClick={() => setDraft(gym)}>
                      Configurar
                    </button>
                    <button type="button" className="btn btn-quiet" onClick={() => setDrop(gym)}>
                      Eliminar
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
      {draft && (
        <GymEditor
          key={draft.id}
          initial={draft}
          onClose={() => setDraft(null)}
          onSave={async (gym, access) => {
            await saveGym(gym, access)
            setDraft(null)
          }}
        />
      )}
      <Modal open={drop !== null} title="Eliminar gimnasio" onClose={() => setDrop(null)}>
        <div className="modal-body">
          <p>Se borra {drop?.name}, con sus personas y sus pagos.</p>
        </div>
        <footer className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={() => setDrop(null)}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={dropping}
            onClick={() => {
              if (!drop) return
              setDropping(true)
              void deleteGym(drop.id)
                .then(() => setDrop(null))
                .catch(() => undefined)
                .finally(() => setDropping(false))
            }}
          >
            {dropping ? 'Eliminando…' : 'Eliminar'}
          </button>
        </footer>
      </Modal>
    </div>
  )
}

function GymEditor({
  initial,
  onClose,
  onSave,
}: {
  initial: Gym
  onClose: () => void
  onSave: (gym: Gym, access: { username: string; password: string }) => Promise<void>
}) {
  const { accounts } = useApp()
  const current = accounts.find((account) => account.role === 'gym' && account.gymId === initial.id)
  const [draft, setDraft] = useState(initial)
  const [email, setEmail] = useState(current?.username ?? '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [logoError, setLogoError] = useState('')
  const [pending, setPending] = useState(false)

  async function onFile(file: File) {
    setLogoError('')
    if (!file.type.startsWith('image/')) {
      setLogoError('El archivo tiene que ser una imagen.')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setLogoError('Esa imagen pesa demasiado.')
      return
    }
    try {
      const logo = await readLogo(file)
      setDraft((current) => ({ ...current, logo }))
    } catch {
      setLogoError('No pudimos leer esa imagen.')
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (draft.name.trim().length < 2) {
      setError('Escribe el nombre del gimnasio.')
      return
    }
    const alertDays = Math.round(draft.alertDays)
    if (alertDays < 0 || alertDays > 365) {
      setError('El aviso va de 0 a 365 días.')
      return
    }
    const user = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user)) {
      setError('Escribe un correo válido.')
      return
    }
    const emailChanged = current?.username !== user
    if ((!current || emailChanged || password) && password.length < 8) {
      setError('La contraseña necesita al menos 8 caracteres.')
      return
    }
    const ownId = draft.id === 'new' ? '' : draft.id
    const taken = accounts.some((account) => account.username === user && account.gymId !== ownId)
    if (taken) {
      setError('Ese correo ya está en uso.')
      return
    }
    setPending(true)
    setError('')
    try {
      await onSave(
        {
          ...draft,
          id: draft.id,
          name: draft.name.trim(),
          city: draft.city.trim(),
          phone: draft.phone.trim(),
          accent: safeHex(draft.accent),
          cycleDays: draft.cycleDays || 30,
          alertDays,
        },
        { username: user, password },
      )
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo guardar.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Modal open wide title={initial.id === 'new' ? 'Nuevo gimnasio' : 'Configurar gimnasio'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="modal-body">
          <div className="brand-preview" style={accentVars(draft.accent) as CSSProperties}>
            <BrandMark gym={draft} size={56} />
            <div>
              <strong>{draft.name.trim() || 'Nombre del gimnasio'}</strong>
              <small>{draft.city.trim() || 'Ciudad'}</small>
            </div>
            <span className="btn btn-primary btn-sm" style={{ background: safeHex(draft.accent), color: readableOn(draft.accent) }}>
              Entrar
            </span>
          </div>
          <div
            className="drop"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              const file = event.dataTransfer.files[0]
              if (file) void onFile(file)
            }}
          >
            <label>
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void onFile(file)
                }}
              />
              {draft.logo ? <img src={draft.logo} alt="" /> : <span>Sube el logo · PNG, JPG o SVG</span>}
            </label>
          </div>
          {draft.logo && (
            <button type="button" className="btn-quiet" onClick={() => setDraft({ ...draft, logo: null })}>
              Quitar logo
            </button>
          )}
          <p className="hint">Se muestra arriba en el panel y como una marca de agua suave.</p>
          {logoError && <p className="error">{logoError}</p>}
          <div className="field">
            <span>Color</span>
            <div className="swatches">
              {ACCENTS.map((color) => (
                <button
                  key={color.hex}
                  type="button"
                  className={safeHex(draft.accent).toLowerCase() === color.hex.toLowerCase() ? 'swatch on' : 'swatch'}
                  style={{ background: color.hex }}
                  aria-label={color.name}
                  onClick={() => setDraft({ ...draft, accent: color.hex })}
                />
              ))}
              <label className="swatch custom" aria-label="Color personalizado">
                <input
                  type="color"
                  value={safeHex(draft.accent)}
                  onChange={(event) => setDraft({ ...draft, accent: event.target.value })}
                />
              </label>
            </div>
            <p className="hint">Blanco y gris se quedan. Este color marca botones, avisos y la selección.</p>
          </div>
          <div className="grid-2">
            <label className="field">
              <span>Nombre</span>
              <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            </label>
            <label className="field">
              <span>Ciudad</span>
              <input value={draft.city} onChange={(event) => setDraft({ ...draft, city: event.target.value })} />
            </label>
          </div>
          <div className="grid-2">
            <label className="field">
              <span>Teléfono del gimnasio</span>
              <input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} />
            </label>
            <label className="field">
              <span>Moneda</span>
              <select value={draft.currency} onChange={(event) => setDraft({ ...draft, currency: event.target.value })}>
                {CURRENCIES.map((currency) => (
                  <option key={currency.id} value={currency.id}>
                    {currency.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid-2">
            <label className="field">
              <span>Correo</span>
              <input
                type="email"
                value={email}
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
                placeholder={current ? 'Sin cambio' : ''}
                autoComplete="new-password"
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
          </div>
          <p className="hint">Con este correo entra directo a este gimnasio.</p>
          <label className="field">
            <span>Avisar con anticipación</span>
            <input
              inputMode="numeric"
              value={draft.alertDays}
              onChange={(event) =>
                setDraft({ ...draft, alertDays: Number(event.target.value.replace(/[^\d]/g, '') || 0) })
              }
            />
          </label>
          <p className="hint">
            El inicio muestra a quien vence dentro de estos días. Cuántos días cubre cada pago se elige al cobrar.
          </p>
          {error && <p className="error">{error}</p>}
        </div>
        <footer className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? 'Guardando…' : 'Guardar'}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
