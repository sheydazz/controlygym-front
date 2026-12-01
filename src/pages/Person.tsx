import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PayDialog } from '../components/PayDialog.tsx'
import { PersonDialog } from '../components/PersonDialog.tsx'
import { Avatar, Icon, Modal, StatusPill } from '../components/ui.tsx'
import { useGym } from '../gym.ts'
import { longDay, mediumDay, methodLabel, money, phoneLabel, reminderText, telHref, waHref } from '../lib/format.ts'
import { coverage, dueLabel, situationSentence } from '../lib/status.ts'
import { useApp } from '../store.tsx'

export function PersonPage() {
  const gym = useGym()
  const { memberId } = useParams()
  const { members, payments, setMemberActive } = useApp()
  const [paying, setPaying] = useState(false)
  const [editing, setEditing] = useState(false)
  const [confirm, setConfirm] = useState(false)

  const member = members.find((item) => item.id === memberId && item.gymId === gym.id)
  if (!member) {
    return (
      <EmptyMiss gymId={gym.id} />
    )
  }

  const cov = coverage(member, gym, payments)
  const history = payments
    .filter((payment) => payment.memberId === member.id)
    .sort((a, b) => (a.paidAt < b.paidAt ? 1 : -1))
  const sentence = !member.active
    ? 'Está dada de baja y no sale en los cobros.'
    : cov.state === 'sin_pago'
      ? 'Todavía no tiene un pago.'
      : cov.due
        ? `${dueLabel(cov)} · ${longDay(cov.due)}`
        : dueLabel(cov)

  return (
    <div>
      <Link to={`/g/${gym.id}/personas`} className="back">
        <Icon name="back" size={16} />
        Personas
      </Link>
      <section className="card profile">
        <Avatar name={member.name} large />
        <div>
          <h1>{member.name}</h1>
          <a className="phone-link" href={telHref(member.phone, gym.currency)}>
            {phoneLabel(member.phone)}
          </a>
          <div className="profile-pills">
            <StatusPill state={member.active ? cov.state : 'baja'} />
          </div>
          <p className="lede">{sentence}</p>
        </div>
      </section>
      <div className="actions-row">
        <button type="button" className="btn btn-primary" onClick={() => setPaying(true)}>
          Registrar pago
        </button>
        <a
          className="btn btn-ghost"
          href={waHref(
            member.phone,
            reminderText(gym.name, member.name, situationSentence(cov)),
            gym.currency,
          )}
          target="_blank"
          rel="noreferrer"
        >
          Avisar
        </a>
      </div>
      <section className="block">
        <div className="section-head">
          <h2>Pagos</h2>
          <span>{history.length}</span>
        </div>
        {history.length === 0 ? (
          <p className="hint">Sin pagos todavía.</p>
        ) : (
          <div className="card pad timeline">
            {history.map((payment) => (
              <article key={payment.id} className="t-item">
                <i />
                <div>
                  <strong>{mediumDay(payment.paidAt)}</strong>
                  <small>
                    {methodLabel(payment.method)} · cubierto hasta {longDay(payment.periodEnd)}
                  </small>
                </div>
                <b>{money(payment.amount, gym.currency)}</b>
              </article>
            ))}
          </div>
        )}
      </section>
      <div className="quiet-row">
        <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>
          Editar nombre o teléfono
        </button>
        {member.active ? (
          <button type="button" className="btn-quiet" onClick={() => setConfirm(true)}>
            Dar de baja
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              void setMemberActive(member.id, true).catch(() => undefined)
            }}
          >
            Activar de nuevo
          </button>
        )}
      </div>
      {paying && (
        <PayDialog gym={gym} members={[member]} memberId={member.id} onClose={() => setPaying(false)} />
      )}
      {editing && <PersonDialog gymId={gym.id} member={member} onClose={() => setEditing(false)} />}
      <Modal open={confirm} title="Dar de baja" onClose={() => setConfirm(false)}>
        <div className="modal-body">
          <p>Deja de salir en los cobros del inicio. El historial de pagos se queda, y se puede activar de nuevo cuando vuelva.</p>
        </div>
        <footer className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              void setMemberActive(member.id, false)
                .then(() => setConfirm(false))
                .catch(() => undefined)
            }}
          >
            Dar de baja
          </button>
        </footer>
      </Modal>
    </div>
  )
}

function EmptyMiss({ gymId }: { gymId: string }) {
  return (
    <div className="empty card">
      <h3>No encontramos a esa persona</h3>
      <Link className="btn btn-primary" to={`/g/${gymId}/personas`}>
        Volver
      </Link>
    </div>
  )
}
