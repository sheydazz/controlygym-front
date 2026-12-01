import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PayDialog } from '../components/PayDialog.tsx'
import { Empty, Icon, SearchBox } from '../components/ui.tsx'
import { useGym } from '../gym.ts'
import { daysBetween, mediumDay, methodLabel, money, norm, parseISO, sameMonth } from '../lib/format.ts'
import { useApp } from '../store.tsx'

function monthTitle(year: number, month: number) {
  const name = new Intl.DateTimeFormat('es-CO', { month: 'long' }).format(new Date(year, month, 1))
  return `${name} ${year}`
}

function coveredDays(start: string, end: string) {
  return Math.max(0, daysBetween(parseISO(start), parseISO(end)))
}

export function Payments() {
  const gym = useGym()
  const { members, payments } = useApp()
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)

  const now = new Date()
  const atCurrent = cursor.year === now.getFullYear() && cursor.month === now.getMonth()
  const label = monthTitle(cursor.year, cursor.month)
  const monthDate = new Date(cursor.year, cursor.month, 1)

  const monthPayments = useMemo(() => {
    return payments
      .filter((payment) => payment.gymId === gym.id && sameMonth(payment.paidAt, monthDate))
      .sort((a, b) => {
        if (a.paidAt !== b.paidAt) return a.paidAt < b.paidAt ? 1 : -1
        return a.createdAt < b.createdAt ? 1 : -1
      })
  }, [payments, gym.id, cursor.year, cursor.month])

  const visible = useMemo(() => {
    const needle = norm(query)
    if (!needle) return monthPayments
    return monthPayments.filter((payment) => {
      const member = members.find((item) => item.id === payment.memberId)
      return norm(`${member?.name ?? ''} ${member?.phone ?? ''}`).includes(needle)
    })
  }, [monthPayments, members, query])

  const sum = monthPayments.reduce((total, payment) => total + payment.amount, 0)
  const choosable = members.filter((member) => member.gymId === gym.id && member.active)

  function shift(delta: number) {
    const next = new Date(cursor.year, cursor.month + delta, 1)
    const cap = new Date()
    if (next.getFullYear() > cap.getFullYear() || (next.getFullYear() === cap.getFullYear() && next.getMonth() > cap.getMonth())) {
      return
    }
    setCursor({ year: next.getFullYear(), month: next.getMonth() })
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <p className="kicker">Caja</p>
          <h1 className="page-title">Pagos</h1>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setOpen(true)} disabled={choosable.length === 0}>
          <Icon name="plus" size={16} />
          Registrar pago
        </button>
      </div>
      <div className="month-nav">
        <button type="button" aria-label="Mes anterior" onClick={() => shift(-1)}>
          <Icon name="back" size={18} />
        </button>
        <strong>{label}</strong>
        <button type="button" className="next" aria-label="Mes siguiente" onClick={() => shift(1)} disabled={atCurrent}>
          <Icon name="back" size={18} />
        </button>
      </div>
      <p className="month-total">
        {monthPayments.length} {monthPayments.length === 1 ? 'pago' : 'pagos'} · {money(sum, gym.currency)}
      </p>
      <div className="toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder="Buscar persona" />
      </div>
      {monthPayments.length === 0 ? (
        <Empty title="Sin pagos este mes" text={`En ${label} no quedó ningún cobro.`} />
      ) : visible.length === 0 ? (
        <Empty title="Sin resultados" text="Nadie en este mes coincide con la búsqueda." />
      ) : (
        <div className="card list">
          {visible.map((payment) => {
            const member = members.find((item) => item.id === payment.memberId)
            const days = coveredDays(payment.periodStart, payment.periodEnd)
            return (
              <article key={payment.id} className="pay-row">
                <div className="pay-who">
                  {member ? (
                    <Link to={`/g/${gym.id}/personas/${payment.memberId}`}>{member.name}</Link>
                  ) : (
                    <span className="pay-name">Persona</span>
                  )}
                  <small>
                    {mediumDay(payment.paidAt)} · {methodLabel(payment.method)} · {days} {days === 1 ? 'día' : 'días'}
                  </small>
                </div>
                <strong>{money(payment.amount, gym.currency)}</strong>
              </article>
            )
          })}
        </div>
      )}
      {open && <PayDialog gym={gym} members={choosable} memberId={null} onClose={() => setOpen(false)} />}
    </div>
  )
}
