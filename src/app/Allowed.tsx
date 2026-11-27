import { Outlet } from 'react-router'
import { useCan, type Permission } from '@/api/session'
import { NoAccess } from '@/pages/NoAccess'

/** Keeps screens, and so their requests, from people the session does not allow. The server checks too. */
export function Allowed({ need, message }: { need: Permission; message: string }) {
  return useCan(need) ? <Outlet /> : <NoAccess message={message} />
}
