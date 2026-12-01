import { Link } from 'react-router-dom'
import { phoneLabel, reminderText, toISO, waHref } from '../lib/format.ts'
import { dueLabel, situationSentence, type MemberView } from '../lib/status.ts'
import { useApp } from '../store.tsx'
import type { Gym } from '../types.ts'
import { Avatar, StatusPill } from './ui.tsx'

export function PersonRow({
  gym,
  item,
  onPay,
}: {
  gym: Gym
  item: MemberView
  onPay: (memberId: string) => void
}) {
  const { markReminded } = useApp()
  const { member, cov } = item
  const remindedToday = member.remindedOn === toISO(new Date())
  const href = waHref(
    member.phone,
    reminderText(gym.name, member.name, situationSentence(cov)),
    gym.currency,
  )
  return (
    <article className="person-row">
      <Link to={`/g/${gym.id}/personas/${member.id}`} className="person-main">
        <Avatar name={member.name} />
        <span>
          <strong>{member.name}</strong>
          <small>
            {phoneLabel(member.phone)} · {member.active ? dueLabel(cov) : 'De baja'}
            {remindedToday ? ' · Avisada hoy' : ''}
          </small>
        </span>
      </Link>
      <StatusPill state={member.active ? cov.state : 'baja'} />
      <div className="row-actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => onPay(member.id)}>
          Registrar pago
        </button>
        <a className="btn btn-ghost btn-sm" href={href} target="_blank" rel="noreferrer" onClick={() => markReminded(member.id)}>
          Avisar
        </a>
      </div>
    </article>
  )
}
