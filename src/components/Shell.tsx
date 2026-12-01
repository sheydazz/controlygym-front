import { useEffect } from 'react'
import { Link, NavLink, Navigate, Outlet, useNavigate, useParams } from 'react-router-dom'
import { BrandMark } from './BrandMark.tsx'
import { Icon, type IconName } from './ui.tsx'
import { useAccent } from '../lib/color.ts'
import { useApp } from '../store.tsx'

export function Shell() {
  const { gymId } = useParams()
  const { gyms, session, logout } = useApp()
  const navigate = useNavigate()
  const gym = gyms.find((item) => item.id === gymId)
  useAccent(gym?.accent ?? '#1C1C1C')

  useEffect(() => {
    document.title = gym ? `${gym.name} · Control Gym` : 'Control Gym'
  }, [gym])

  if (!session) return null
  if (!gym) return <Navigate to={session.role === 'super' ? '/admin' : '/'} replace />

  const items: { to: string; label: string; icon: IconName; end?: boolean }[] = [
    { to: `/g/${gym.id}`, label: 'Inicio', icon: 'home', end: true },
    { to: `/g/${gym.id}/personas`, label: 'Personas', icon: 'people' },
    { to: `/g/${gym.id}/pagos`, label: 'Pagos', icon: 'pay' },
  ]

  function exit() {
    logout()
    navigate('/')
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-brand">
          <BrandMark gym={gym} size={36} />
          <div>
            <strong>{gym.name}</strong>
            <small>{gym.city || 'Gimnasio'}</small>
          </div>
        </div>
        <div className="topbar-actions">
          {session.role === 'super' && (
            <Link to="/admin" className="btn btn-ghost btn-sm back-link">
              <Icon name="back" size={16} />
              <span>Panel</span>
            </Link>
          )}
          <span className="who">{session.name}</span>
          <button type="button" className="icon-btn" onClick={exit} aria-label="Salir">
            <Icon name="out" />
          </button>
        </div>
      </header>
      <div className="body">
        <aside className="sidebar">
          <nav>
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
              >
                <Icon name={item.icon} />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <div className="main">
          <div className="watermark" aria-hidden="true">
            <BrandMark gym={gym} className="ghost-mark" />
          </div>
          <div className="content">
            <Outlet context={{ gym }} />
          </div>
        </div>
      </div>
      <nav className="tabbar">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => (isActive ? 'tab active' : 'tab')}
          >
            <Icon name={item.icon} />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
