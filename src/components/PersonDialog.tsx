import { useState, type FormEvent } from 'react'
import { currencySymbol, digits, toISO } from '../lib/format.ts'
import { useApp } from '../store.tsx'
import type { Member, PayMethod } from '../types.ts'
import { CoverageFields } from './CoverageFields.tsx'
import { Modal } from './ui.tsx'

const METHODS: { id: PayMethod; label: string }[] = [
  { id: 'efectivo', label: 'Efectivo' },
  { id: 'transferencia', label: 'Transferencia' },
]

export function PersonDialog({
  gymId,
  member,
  onClose,
}: {
  gymId: string
  member: Member | null
  onClose: () => void
}) {
  const { members, gyms, saveMember } = useApp()
  const gym = gyms.find((item) => item.id === gymId)
  const [name, setName] = useState(member?.name ?? '')
  const [phone, setPhone] = useState(member?.phone ?? '')
  const [withPay, setWithPay] = useState(false)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PayMethod>('efectivo')
  const [days, setDays] = useState('30')
  const [paidAt, setPaidAt] = useState(toISO(new Date()))
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const clean = name.trim().replace(/\s+/g, ' ')
    if (clean.length < 2) {
      setError('Escribe el nombre.')
      return
    }
    if (digits(phone).length < 7) {
      setError('El teléfono está incompleto.')
      return
    }
    const taken = members.some(
      (item) => item.gymId === gymId && item.id !== member?.id && digits(item.phone) === digits(phone),
    )
    if (taken) {
      setError('Ese teléfono ya está en este gimnasio.')
      return
    }
    const cycleDays = Number(days)
    const value = Number(amount)
    if (!member && withPay) {
      if (!Number.isFinite(value) || value <= 0) {
        setError('Escribe el monto.')
        return
      }
      if (!paidAt) {
        setError('Elige la fecha del pago.')
        return
      }
      if (!Number.isInteger(cycleDays) || cycleDays < 1 || cycleDays > 365) {
        setError('Los días van de 1 a 365.')
        return
      }
    }
    setPending(true)
    setError('')
    try {
      await saveMember({
        id: member?.id,
        gymId,
        name: clean,
        phone: phone.trim(),
        payment: !member && withPay ? { amount: Math.round(value), method, paidAt, cycleDays } : null,
      })
      onClose()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo guardar.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Modal open title={member ? 'Editar persona' : 'Nueva persona'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="modal-body">
          <label className="field">
            <span>Nombre</span>
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Camila Ríos" autoFocus />
          </label>
          <label className="field">
            <span>Teléfono</span>
            <input
              value={phone}
              inputMode="tel"
              onChange={(event) => setPhone(event.target.value)}
              placeholder="310 555 0101"
            />
          </label>
          {!member && (
            <label className="check">
              <input type="checkbox" checked={withPay} onChange={(event) => setWithPay(event.target.checked)} />
              Registrar el primer pago
            </label>
          )}
          {!member && withPay && (
            <>
              <label className="field">
                <span>Monto</span>
                <div className="input-prefix">
                  <em>{currencySymbol(gym?.currency ?? 'COP')}</em>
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
            </>
          )}
          {!member && !withPay && <p className="hint">Si no cobras ahora, queda como que nunca ha pagado.</p>}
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
