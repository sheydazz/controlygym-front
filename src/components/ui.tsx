import { useEffect, useRef, type ReactNode } from 'react'
import type { PayState } from '../lib/status.ts'

export type IconName = 'home' | 'people' | 'pay' | 'plus' | 'out' | 'back' | 'search' | 'close' | 'chat' | 'check'

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }
  if (name === 'home') {
    return (
      <svg {...props}>
        <path d="M4 10.5 12 4l8 6.5" />
        <path d="M6.5 9.8V20h11V9.8" />
      </svg>
    )
  }
  if (name === 'people') {
    return (
      <svg {...props}>
        <circle cx="12" cy="8" r="3" />
        <path d="M5.5 19.2c.8-3 3.1-4.5 6.5-4.5s5.7 1.5 6.5 4.5" />
      </svg>
    )
  }
  if (name === 'pay') {
    return (
      <svg {...props}>
        <rect x="3.5" y="6" width="17" height="12" rx="2" />
        <path d="M3.5 10h17" />
      </svg>
    )
  }
  if (name === 'plus') return <svg {...props}><path d="M12 6v12M6 12h12" /></svg>
  if (name === 'out') {
    return (
      <svg {...props}>
        <path d="M10 7V5h9v14h-9v-2" />
        <path d="M13 12H4" />
        <path d="m7 9-3 3 3 3" />
      </svg>
    )
  }
  if (name === 'back') return <svg {...props}><path d="M14.5 6 8.5 12l6 6" /></svg>
  if (name === 'search') {
    return (
      <svg {...props}>
        <circle cx="11" cy="11" r="6" />
        <path d="m16 16 4 4" />
      </svg>
    )
  }
  if (name === 'close') return <svg {...props}><path d="m7 7 10 10M17 7 7 17" /></svg>
  if (name === 'chat') return <svg {...props}><path d="M5 16.2 3.5 19.5l3.4-1.1A8 8 0 1 0 5 16.2z" /></svg>
  return (
    <svg {...props}>
      <circle cx="12" cy="12" r="8" />
      <path d="m8.2 12.2 2.4 2.4 5-5.2" />
    </svg>
  )
}

export function Modal({
  open,
  title,
  onClose,
  wide,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  wide?: boolean
  children: ReactNode
}) {
  const closeRef = useRef(onClose)

  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current()
    }
    window.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open])

  if (!open) return null

  return (
    <div className="modal-back" onMouseDown={() => closeRef.current()}>
      <div
        className={wide ? 'modal-card modal-wide' : 'modal-card'}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <h2 id="dialog-title">{title}</h2>
          <button type="button" className="icon-btn" onClick={() => closeRef.current()} aria-label="Cerrar">
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </div>
  )
}

const PILL: Record<PayState | 'baja', string> = {
  hoy: 'Vence hoy',
  pronto: 'Pronto',
  vencido: 'Vencido',
  sin_pago: 'Sin pago',
  aldia: 'Al día',
  baja: 'De baja',
}

export function StatusPill({ state }: { state: PayState | 'baja' }) {
  return (
    <span className={`pill pill-${state}`}>
      <i />
      {PILL[state]}
    </span>
  )
}

export function Avatar({ name, large }: { name: string; large?: boolean }) {
  const bits = name.trim().split(/\s+/).slice(0, 2)
  const letters = bits.map((part) => part[0] ?? '').join('').toUpperCase()
  return <span className={large ? 'avatar lg' : 'avatar'}>{letters || '·'}</span>
}

export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
}) {
  return (
    <label className="search">
      <Icon name="search" size={18} />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  )
}

export function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty card">
      <span className="empty-mark" />
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  )
}
