import { useQuery } from '@tanstack/react-query'
import { Navigate, Outlet } from 'react-router'
import { api, isStatus } from '@/api/client'
import { SESSION_KEY } from '@/api/queryClient'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { Spinner } from '@/components/ui/spinner'
import { NoAccess } from '@/pages/NoAccess'
import { FullPage } from '@/pages/FullPage'

export function RequireAuth() {
  // GET /session/ is planned in crm_api.md and not built yet. Only the status is used: no response shape is assumed.
  const session = useQuery({
    queryKey: SESSION_KEY,
    queryFn: async () => {
      await api('GET', '/session/')
      return true
    },
    throwOnError: false,
  })

  // 404 means the backend has no session endpoint yet, so nobody can be signed in.
  if (isStatus(session.error, 401, 404)) return <Navigate to="/login" replace />
  if (isStatus(session.error, 403)) return <FullPage><NoAccess message={session.error!.message} /></FullPage>
  if (session.data) return <Outlet />
  if (session.error)
    return (
      <FullPage>
        <ErrorState title="Cannot open the app" description={session.error.message}>
          <Button onClick={() => void session.refetch()}>Try again</Button>
        </ErrorState>
      </FullPage>
    )
  return (
    <FullPage>
      <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner /> Loading
      </div>
    </FullPage>
  )
}
