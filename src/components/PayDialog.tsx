import { useState, type FormEvent } from 'react'
import { currencySymbol, longDay, money, receiptText, toISO, waHref } from '../lib/format.ts'
import { dueLabel, latestPayment, nextWindow, views } from '../lib/status.ts'
import { useApp } from '../store.tsx'
import type { Gym, Member, PayMethod } from '../types.ts'
import { CoverageFields } from './CoverageFields.tsx'
import { Modal } from './ui.tsx'

const METHODS: { id: PayMethod; label: string }[] = [
  { id: 'efectivo', label: 'Efectivo' },
  { id: 'transferencia', label: 'Transferencia' },
]

export function PayDialog({
  gym,
  members,
  memberId,
  onClose,
}: {
  gym: Gym
  members: Member[]
  memberId: string | null
  onClose: () => void
}) {
  const { payments, addPayment } = useApp()
  const [person, setPerson] = useState(memberId || members.find((item) => item.active)?.id || members[0]?.id || '')
  const [amount, setAmount] = useState('')
  const [paidAt, setPaidAt] = useState(toISO(new Date()))
  const [method, setMethod] = useState<PayMethod>('efectivo')
  const [days, setDays] = useState('30')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [doneId, setDoneId] = useState<string | null>(null)

  const selected = members.find((item) => item.id === person) ?? null
  const done = payments.find((item) => item.id === doneId) ?? null
  const last = selected ? latestPayment(payments, selected.id) : null
  const cycleDays = Number(days)
  const daysOk = Number.isInteger(cycleDays) && cycleDays >= 1 && cycleDays <= 365
  const preview = selected && paidAt && daysOk && !done ? nextWindow(last, cycleDays, paidAt) : null
  const kept = Boolean(preview && last && last.periodEnd >= paidAt)
  const current = selected ? views(gym, [selected], payments)[0] : null

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!selected) {
      setError('Elige una persona.')
      return
    }
    const value = Number(amount)
    if (!Number.isFinite(value) || value <= 0) {
      setError('Escribe el monto.')
      return
    }
    if (!paidAt) {
      setError('Elige la fecha del pago.')
      return
    }
    if (!daysOk) {
      setError('Los días van de 1 a 365.')
      return
    }
    setPending(true)
    setError('')
    try {
      const payment = await addPayment({
        gymId: gym.id,
        memberId: selected.id,
        amount: Math.round(value),
        method,
        paidAt,
        cycleDays,
      })
      setDoneId(payment.id)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo registrar el pago.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Modal open title={done ? 'Pago registrado' : 'Registrar pago'} onClose={onClose}>
      {done && selected ? (
        <div className="modal-body success">
          <span className="success-mark" aria-hidden="true" />
          <h3>{selected.name.split(' ')[0]} queda al día</h3>
          <p>
            Cubrimos {money(done.amount, gym.currency)} hasta el {longDay(done.periodEnd)}.
          </p>
          <div className="modal-actions">
            <a
              className="btn btn-primary"
              href={waHref(
                selected.phone,
                receiptText(gym.name, selected.name, money(done.amount, gym.currency), longDay(done.periodEnd)),
                gym.currency,
              )}
              target="_blank"
              rel="noreferrer"
            >
              Enviar comprobante
            </a>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Listo
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="modal-body">
            <label className="field">
              <span>Persona</span>
              <select value={person} onChange={(event) => setPerson(event.target.value)}>
                {members.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            {current && <p className="hint tight">{dueLabel(current.cov)}</p>}
            <label className="field">
              <span>Monto</span>
              <div className="input-prefix">
                <em>{currencySymbol(gym.currency)}</em>
                <input
                  inputMode="numeric"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value.replace(/[^\d]/g, ''))}
                />
              </div>
            </label>
            <label className="field">
              <span>Fecha del pago</span>
              <input type="date" value={paidAt} onChange={(event) => setPaidAt(event.target.value)} />
            </label>
            <div className="field">
              <span>Cómo pagó</span>
              <div className="segment">
                {METHODS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={method === item.id ? 'on' : ''}
                    onClick={() => setMethod(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <CoverageFields days={days} onDays={setDays} />
            {preview && (
              <div className="preview-box">
                Queda cubierto hasta el {longDay(preview.periodEnd)}
                <small>
                  Este pago cubre {cycleDays} {cycleDays === 1 ? 'día' : 'días'}.
                  {kept ? ' Los días que todavía tenía no se pierden.' : ''}
                </small>
              </div>
            )}
            {error && <p className="error">{error}</p>}
          </div>
          <footer className="modal-foot">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={pending || members.length === 0}>
              {pending ? 'Registrando…' : 'Registrar'}
            </button>
          </footer>
        </form>
      )}
    </Modal>
  )
}
