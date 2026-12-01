import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { Shell } from './components/Shell.tsx'
import { Admin } from './pages/Admin.tsx'
import { Dashboard } from './pages/Dashboard.tsx'
import { Login } from './pages/Login.tsx'
import { Payments } from './pages/Payments.tsx'
import { People } from './pages/People.tsx'
import { PersonPage } from './pages/Person.tsx'
import { Boot } from './pages/Boot.tsx'
import { useApp } from './store.tsx'

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/admin" element={<RequireSuper />} />
      <Route path="/g/:gymId" element={<RequireGym />}>
        <Route index element={<Dashboard />} />
        <Route path="personas" element={<People />} />
        <Route path="personas/:memberId" element={<PersonPage />} />
        <Route path="pagos" element={<Payments />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function RequireSuper() {
  const { session, ready } = useApp()
  if (!ready) return <Boot />
  if (!session) return <Navigate to="/" replace />
  if (session.role !== 'super') return <Navigate to={session.gymId ? `/g/${session.gymId}` : '/'} replace />
  return <Admin />
}

function RequireGym() {
  const { gymId } = useParams()
  const { session, ready } = useApp()
  if (!ready) return <Boot />
  if (!session) return <Navigate to={gymId ? `/?gym=${gymId}` : '/'} replace />
  if (session.role === 'gym' && session.gymId !== gymId) {
    return <Navigate to={session.gymId ? `/g/${session.gymId}` : '/'} replace />
  }
  return <Shell />
}
