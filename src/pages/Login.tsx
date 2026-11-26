import { skipToken, useQuery } from '@tanstack/react-query'
import { Navigate, useLocation } from 'react-router'
import { isStatus } from '@/api/client'
import { NOTICE_KEY } from '@/api/queryClient'
import { useEnterSession, useLogin, useSession } from '@/api/session'
import { Loading, SessionProblem } from '@/app/SessionStatus'
import { LoginPass } from '@/components/ui/login-pass'
import { ThemeToggle } from '@/components/ui/theme-toggle'

/** How long the "Admitted" stamp shows before the app opens. */
const STAMP_MS = 700

export function Login() {
  // Asking for the session also sets the CSRF cookie that signing in needs.
  const session = useSession()
  const notice = useQuery<string>({ queryKey: NOTICE_KEY, queryFn: skipToken }).data
  const state = useLocation().state as { from?: string } | null
  const login = useLogin()
  const enter = useEnterSession()

  const signedOut = isStatus(session.error, 401)
  if (session.data && !signedOut) return <Navigate to={state?.from ?? '/'} replace />
  if (session.error && !signedOut) return <SessionProblem error={session.error} retry={() => void session.refetch()} />
  if (!session.error) return <Loading />

  return (
    <main className="relative grid">
      <div className="absolute top-4 right-4 z-10"><ThemeToggle /></div>
      <LoginPass
        appName="PQ Platform"
        className="min-h-dvh"
        notice={notice}
        footer="Use your current web app login. Need an account? Ask your workspace owner to invite you."
        onSignIn={async (values) => {
          const signedIn = await login.mutateAsync(values)
          setTimeout(() => enter(signedIn), STAMP_MS)
        }}
      />
    </main>
  )
}
