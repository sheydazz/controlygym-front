import { useMemo, useState } from 'react'
import { PayDialog } from '../components/PayDialog.tsx'
import { PersonDialog } from '../components/PersonDialog.tsx'
import { PersonRow } from '../components/PersonRow.tsx'
import { Empty, Icon, SearchBox } from '../components/ui.tsx'
import { useGym } from '../gym.ts'
import { norm } from '../lib/format.ts'
import { views, type PayState } from '../lib/status.ts'
import { useApp } from '../store.tsx'

const ORDER: Record<PayState, number> = {
  sin_pago: 0,
  vencido: 1,
  hoy: 2,
  pronto: 3,
  aldia: 4,
}

export function People() {
  const gym = useGym()
  const { members, payments } = useApp()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'activas' | 'inactivas' | 'todas'>('activas')
  const [creating, setCreating] = useState(false)
  const [payFor, setPayFor] = useState<string | null>(null)

  const list = useMemo(() => {
    const needle = norm(query)
    return views(gym, members, payments)
      .filter((item) => {
        if (filter === 'activas' && !item.member.active) return false
        if (filter === 'inactivas' && item.member.active) return false
        if (!needle) return true
        return norm(`${item.member.name} ${item.member.phone}`).includes(needle)
      })
      .sort((a, b) => {
        if (a.member.active !== b.member.active) return a.member.active ? -1 : 1
        const rank = ORDER[a.cov.state] - ORDER[b.cov.state]
        if (rank !== 0) return rank
        return a.member.name.localeCompare(b.member.name, 'es')
      })
  }, [gym, members, payments, query, filter])

  const choosable = members.filter((member) => member.gymId === gym.id && (member.active || member.id === payFor))

  return (
    <div>
      <div className="page-head">
        <div>
          <p className="kicker">Directorio</p>
          <h1 className="page-title">Personas</h1>
          <p className="lede">Nombre y teléfono. El estado del pago se ve al lado.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
          <Icon name="plus" size={16} />
          Nueva persona
        </button>
      </div>
      <div className="toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder="Buscar por nombre o teléfono" />
      </div>
      <div className="chips">
        {(
          [
            ['activas', 'Activas'],
            ['inactivas', 'De baja'],
            ['todas', 'Todas'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" className={filter === id ? 'chip on' : 'chip'} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <Empty
          title={query ? 'Nadie coincide' : 'Sin personas'}
          text={query ? 'Prueba con otro nombre o teléfono.' : 'Agrega a alguien con su nombre y teléfono.'}
        />
      ) : (
        <div className="card list people-gap">
          {list.map((item) => (
            <PersonRow key={item.member.id} gym={gym} item={item} onPay={setPayFor} />
          ))}
        </div>
      )}
      {creating && <PersonDialog gymId={gym.id} member={null} onClose={() => setCreating(false)} />}
      {payFor && <PayDialog gym={gym} members={choosable} memberId={payFor} onClose={() => setPayFor(null)} />}
    </div>
  )
}
