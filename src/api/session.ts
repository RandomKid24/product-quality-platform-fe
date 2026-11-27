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
/** What this person may do in the active company. Show and hide by these, never by role; the server still checks. */
export interface Permissions {
  manage_products: boolean
  manage_api_keys: boolean
  manage_team: boolean
  delete_errors: boolean
  view_audit_log: boolean
  view_reports: boolean
  manage_leads: boolean
  manage_expenses: boolean
  manage_costing: boolean
  manage_payroll: boolean
  manage_attendance: boolean
  manage_leave_policies: boolean
  approve_leave: boolean
  manage_servers: boolean
  see_all_dsr: boolean
}
export type Permission = keyof Permissions
export interface Session {
  user: { id: number; name: string; email: string }
  /** null for a staff user with no company. */
  company: Company | null
  companies: Company[]
  /** May open app users, saved cards, scan quality and email settings in the active company. */
  platform_admin: boolean
  /** null when there is no company. */
  permissions: Permissions | null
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

/** One permission of the active company: false until the session says yes. */
export const useCan = (permission: Permission) => useSession().data?.permissions?.[permission] === true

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
      // Ask once more, so the permissions are surely the new company's.
      void client.invalidateQueries({ queryKey: SESSION_KEY })
      onSwitched()
    },
    // 404: the list of companies is out of date.
    onError: (error) => {
      if (isStatus(error, 404)) void client.invalidateQueries({ queryKey: SESSION_KEY })
    },
  })
}
