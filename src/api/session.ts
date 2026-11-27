import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, isStatus } from './client'
import { stopPush } from './push'
import { PRIVATE_KEY, SESSION_KEY } from './queryClient'

// Shapes as returned by the backend: apps/webapi/session.py (GET /api/web/v1/schema/).
export type Role = 'owner' | 'admin' | 'developer' | 'support' | 'viewer'
export interface Company {
  id: number
  name: string
  role: Role
}
export interface Session {
  user: { id: number; name: string; email: string }
  /** null for a staff user with no company. */
  company: Company | null
  companies: Company[]
  /** May open app users, saved cards, scan quality and email settings in the active company. */
  platform_admin: boolean
}
export interface LoginDetails {
  username: string
  password: string
}

export function useSession() {
  return useQuery({
    queryKey: SESSION_KEY,
    queryFn: () => api<Session>('GET', '/session/'),
    throwOnError: false,
    // Signed out is limited to 20 requests a minute: never re-ask just because a screen appeared or got focus.
    retryOnMount: false,
    refetchOnWindowFocus: (query) => !query.state.error,
    staleTime: 60_000,
  })
}

export function useLogin() {
  return useMutation({
    mutationFn: (details: LoginDetails) => api<Session>('POST', '/session/login/', details),
  })
}

/** Opens the app with a new session. Separate from useLogin so the login screen can show its result first. */
export function useEnterSession() {
  const client = useQueryClient()
  return (session: Session) => {
    // Drop everything from before. The session query stays, so the screens watching it hear about the new one.
    client.removeQueries({ predicate: (query) => query.queryKey[0] !== SESSION_KEY[0] })
    client.getMutationCache().clear()
    client.setQueryData(SESSION_KEY, session)
  }
}

/** First-run setup, for a signed-in person with no company. The answer is the new session. */
export function useCreateCompany() {
  const enter = useEnterSession()
  return useMutation({ mutationFn: (name: string) => api<Session>('POST', '/companies/', { name }), onSuccess: enter })
}

export function useLogout(onSignedOut: () => void) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await stopPush().catch(() => {}) // the next person on this browser must not get these notifications
      await api<void>('POST', '/session/logout/').catch((error: unknown) => {
        if (!isStatus(error, 401)) throw error // 401: already signed out
      })
    },
    onSuccess: () => {
      client.removeQueries() // nothing of this person stays in memory
      onSignedOut()
    },
  })
}

export function useSwitchCompany(onSwitched: () => void) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (companyId: number) => api<Session>('POST', '/session/company/', { company_id: companyId }),
    onSuccess: (session) => {
      // Private data is dropped, not asked for again: opening saved cards is written to an access log.
      client.removeQueries({ queryKey: [PRIVATE_KEY] })
      client.setQueryData(SESSION_KEY, session)
      // Everything else belongs to the old company.
      void client.resetQueries({ predicate: (query) => query.queryKey[0] !== SESSION_KEY[0] })
      onSwitched()
    },
    // 404: the list of companies is out of date.
    onError: (error) => {
      if (isStatus(error, 404)) void client.invalidateQueries({ queryKey: SESSION_KEY })
    },
  })
}
