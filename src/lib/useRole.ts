import { useSession } from '@/api/session'

/** The person's role in the current company, and whether they run it. The server decides; this only hides buttons. */
export function useRole() {
  const role = useSession().data?.company?.role
  return { role, manager: role === 'owner' || role === 'admin' }
}
