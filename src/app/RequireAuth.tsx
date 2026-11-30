import { Navigate, Outlet, useLocation } from 'react-router'
import { isStatus } from '@/api/client'
import { useSession } from '@/api/session'
import { FullPage } from '@/pages/FullPage'
import { NoAccess } from '@/pages/NoAccess'
import { Loading, SessionProblem, useHeldError } from './SessionStatus'

export function RequireAuth() {
  const session = useSession()
  const { pathname, search } = useLocation()
  const held = useHeldError(session)

  // Checked before `data`: after a background re-check the old session is still cached.
  if (isStatus(session.error, 401)) return <Navigate to="/login" replace state={{ from: pathname + search }} />
  if (isStatus(session.error, 403)) return <FullPage><NoAccess message={session.error!.message} /></FullPage>
  if (session.data) return <Outlet />
  if (held) return <SessionProblem error={held} busy={session.isFetching} retry={() => void session.refetch()} />
  return <Loading />
}
