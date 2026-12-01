import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PayDialog } from '../components/PayDialog.tsx'
import { PersonRow } from '../components/PersonRow.tsx'
import { Empty, Modal } from '../components/ui.tsx'
import { useGym } from '../gym.ts'
import { firstName, inMonth, lastMonths, longDay, money, monthShort, reminderText, sameMonth, toISO, waHref, weekChip } from '../lib/format.ts'
import { dueLabel, situationSentence, splitViews, views, type MemberView } from '../lib/status.ts'
import { useApp } from '../store.tsx'

export function Dashboard() {
  const gym = useGym()
  const { members, payments, session, markReminded } = useApp()
  const navigate = useNavigate()
  const [filter, setFilter] = useState('open')
  const [showOk, setShowOk] = useState(false)
  const [payFor, setPayFor] = useState<string | null | undefined>(undefined)
  const [remind, setRemind] = useState<MemberView[] | null>(null)
  const [queue, setQueue] = useState(false)

  const list = views(gym, members, payments)
  const parts = splitViews(list)
  const today = new Date()
  const todayIso = toISO(today)
  const pendingDue = parts.due.filter((item) => item.member.remindedOn !== todayIso)
  const nextDue = pendingDue[0] ?? null
  const span = Math.min(14, Math.max(7, gym.alertDays))
  const days = Array.from({ length: span }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + index)
    const iso = toISO(date)
    const count = list.filter((item) => item.member.active && item.cov.due === iso).length
    return { iso, date, count, label: index === 0 ? 'Hoy' : weekChip(date) }
  })

  const collected = payments
    .filter((payment) => payment.gymId === gym.id && inMonth(payment.paidAt))
    .reduce((sum, payment) => sum + payment.amount, 0)
  const monthCount = payments.filter((payment) => payment.gymId === gym.id && inMonth(payment.paidAt)).length
  const activeCount = list.filter((item) => item.member.active).length
  const series = lastMonths(6).map((month) => ({
    label: monthShort(month),
    value: payments
      .filter((payment) => payment.gymId === gym.id && sameMonth(payment.paidAt, month))
      .reduce((sum, payment) => sum + payment.amount, 0),
    current: month.getMonth() === today.getMonth() && month.getFullYear() === today.getFullYear(),
  }))
  const maxBar = Math.max(...series.map((item) => item.value), 1)
  const urgent = parts.hoy.length + parts.due.length
  const lede =
    urgent === 0
      ? parts.pronto.length === 0
        ? 'Nadie necesita cobro. El panel está tranquilo.'
        : parts.pronto.length === 1
          ? 'Nadie debe hoy. Hay 1 persona que vence pronto.'
          : `Nadie debe hoy. Hay ${parts.pronto.length} personas que vencen pronto.`
      : urgent === 1
        ? 'Hay 1 persona que necesita cobro.'
        : `Hay ${urgent} personas que necesitan cobro.`

  function toggle(next: string) {
    setFilter((current) => (current === next ? 'open' : next))
  }

  const filtered =
    filter === 'open'
      ? null
      : filter === 'due'
        ? parts.due
        : list.filter((item) => item.member.active && item.cov.due === filter)

  const choosable = members.filter((member) => member.gymId === gym.id && (member.active || member.id === payFor))

  return (
    <div className="dash">
      <div className="page-head">
        <div>
          <p className="kicker">{today.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase())}</p>
          <h1 className="page-title">Hola, {firstName(session?.name || '')}</h1>
          <p className="lede">{lede}</p>
        </div>
      </div>

      <div className="kpis">
        <button type="button" className="kpi" onClick={() => navigate('personas')}>
          <span>Activas</span>
          <strong>{activeCount}</strong>
        </button>
        <button type="button" className="kpi" onClick={() => toggle(todayIso)}>
          <span>Vencen hoy</span>
          <strong>{parts.hoy.length}</strong>
        </button>
        <button type="button" className="kpi" onClick={() => toggle('due')}>
          <span>Vencidos</span>
          <strong>{parts.due.length}</strong>
          <em>{parts.due.some((item) => item.cov.state === 'sin_pago') ? 'incluye sin pago' : 'fecha pasada'}</em>
        </button>
        <button type="button" className="kpi" onClick={() => navigate('pagos')}>
          <span>Este mes</span>
          <strong>{money(collected, gym.currency)}</strong>
        </button>
      </div>

      <div className="strip" aria-label="Vencimientos de los próximos días">
        <button type="button" className={filter === 'due' ? 'day on due-chip' : 'day due-chip'} onClick={() => toggle('due')}>
          <small>Vencidos</small>
          <strong>{parts.due.length}</strong>
          <em>{parts.due.some((item) => item.cov.state === 'sin_pago') ? 'sin pago' : 'atraso'}</em>
        </button>
        {days.map((day) => (
          <button
            key={day.iso}
            type="button"
            className={filter === day.iso ? 'day on' : 'day'}
            onClick={() => toggle(day.iso)}
          >
            <small>{day.label}</small>
            <strong>{day.date.getDate()}</strong>
            <em>{day.count}</em>
          </button>
        ))}
      </div>

      <div className="dash-body">
        <div>
          {activeCount === 0 ? (
            <Empty
              title="Todavía no hay personas"
              text="Agrega a alguien con su nombre y teléfono. El pago se registra cuando cobre."
              action={
                <Link className="btn btn-primary" to="personas">
                  Ir a personas
                </Link>
              }
            />
          ) : filtered ? (
            <section className="block">
              <div className="section-head">
                <h2>{filter === 'due' ? 'Vencidos' : filter === todayIso ? 'Vencen hoy' : `Vencen el ${longDay(filter)}`}</h2>
                <span>{filtered.length}</span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFilter('open')}>
                  Ver todo
                </button>
              </div>
              {filtered.length === 0 ? (
                <Empty title="Nadie en este grupo" text="Prueba otro día o vuelve al tablero completo." />
              ) : (
                <div className="card list">
                  {filtered.map((item) => (
                    <PersonRow key={item.member.id} gym={gym} item={item} onPay={setPayFor} />
                  ))}
                </div>
              )}
            </section>
          ) : (
            <>
              {urgent + parts.pronto.length === 0 && (
                <Empty title="Todo está al día" text="Nadie vence en los próximos días." />
              )}
              <Block title="Vencen hoy" people={parts.hoy} gym={gym} onPay={setPayFor} onRemind={() => setRemind(parts.hoy)} />
              <Block
                title="Vencidos"
                people={parts.due}
                gym={gym}
                onPay={setPayFor}
                onRemind={() => setQueue(true)}
                remindLabel={pendingDue.length === 0 ? 'Avisadas hoy' : 'Avisar a todas'}
              />
              <Block
                title={gym.alertDays === 1 ? 'Mañana' : `En los próximos ${gym.alertDays} días`}
                people={parts.pronto}
                gym={gym}
                onPay={setPayFor}
                onRemind={() => setRemind(parts.pronto)}
              />
              {parts.ok.length > 0 && (
                <section className="block">
                  <button type="button" className="quiet-fold" onClick={() => setShowOk((value) => !value)}>
                    {showOk ? 'Ocultar las que están al día' : `Ver ${parts.ok.length} al día`}
                  </button>
                  {showOk && (
                    <div className="card list">
                      {parts.ok.map((item) => (
                        <PersonRow key={item.member.id} gym={gym} item={item} onPay={setPayFor} />
                      ))}
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
        <aside className="side-col">
          <section className="card pad">
            <p className="kicker">Recaudo</p>
            <strong className="big">{money(collected, gym.currency)}</strong>
            <p className="hint">
              {monthCount === 1 ? '1 pago este mes' : `${monthCount} pagos este mes`}
            </p>
            <div className="bars">
              {series.map((item) => (
                <div key={item.label} className={item.current ? 'bar on' : 'bar'}>
                  <div className="bar-grow">
                    <div
                      className="bar-fill"
                      style={{ height: item.value === 0 ? 0 : `${Math.max(8, (item.value / maxBar) * 100)}%` }}
                    />
                  </div>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>

      {payFor !== undefined && (
        <PayDialog
          key={payFor ?? 'any'}
          gym={gym}
          members={choosable}
          memberId={payFor}
          onClose={() => setPayFor(undefined)}
        />
      )}
      <Modal open={queue} title="Avisar a todas" onClose={() => setQueue(false)}>
        <div className="modal-body">
          {nextDue ? (
            <>
              <div className="queue-step">
                <span className="kicker">{pendingDue.length === 1 ? '1 por avisar' : `${pendingDue.length} por avisar`}</span>
                <small>{dueLabel(nextDue.cov)}</small>
              </div>
              <p className="lede" style={{ marginTop: 8 }}>{nextDue.member.name}</p>
              <p className="queue-msg">{reminderText(gym.name, nextDue.member.name, situationSentence(nextDue.cov))}</p>
              <a
                className="btn btn-primary btn-block"
                href={waHref(nextDue.member.phone, reminderText(gym.name, nextDue.member.name, situationSentence(nextDue.cov)), gym.currency)}
                target="_blank"
                rel="noreferrer"
                onClick={() => markReminded(nextDue.member.id)}
              >
                Enviar siguiente
              </a>
              <p className="hint">Se abre WhatsApp con el mensaje listo. Tú solo das enviar, y sigue la siguiente.</p>
            </>
          ) : (
            <p>Listo. Hoy ya avisaste a las personas vencidas.</p>
          )}
        </div>
      </Modal>
      <Modal open={remind !== null} title="Avisar por WhatsApp" onClose={() => setRemind(null)}>
        <div className="modal-body">
          <p className="hint">Se abre un chat por persona, con el mensaje listo.</p>
          <div className="remind-list">
            {remind?.map((item) => (
              <a
                key={item.member.id}
                className="remind"
                href={waHref(
                  item.member.phone,
                  reminderText(gym.name, item.member.name, situationSentence(item.cov)),
                  gym.currency,
                )}
                target="_blank"
                rel="noreferrer"
              >
                <span>
                  {item.member.name}
                  <small>{item.member.phone}</small>
                </span>
                <strong>Abrir</strong>
              </a>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  )
}

function Block({
  title,
  people,
  gym,
  onPay,
  onRemind,
  remindLabel = 'Avisar',
}: {
  title: string
  people: MemberView[]
  gym: ReturnType<typeof useGym>
  onPay: (id: string) => void
  onRemind: () => void
  remindLabel?: string
}) {
  if (people.length === 0) return null
  return (
    <section className="block">
      <div className="section-head">
        <h2>{title}</h2>
        <span>{people.length}</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onRemind}>
          {remindLabel}
        </button>
      </div>
      <div className="card list">
        {people.map((item) => (
          <PersonRow key={item.member.id} gym={gym} item={item} onPay={onPay} />
        ))}
      </div>
    </section>
  )
}
