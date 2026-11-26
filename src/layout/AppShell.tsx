import type { ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router'
import { FloatingShell } from '@/components/ui/floating-shell'
import { ShieldCheckIcon, TicketIcon } from '@/components/ui/icons'

// Add a link only when its screen is built.
const LINKS = [{ to: '/tickets', label: 'Tickets', icon: <TicketIcon /> }]

/** `company` and `user` fill the top bar. `banner` shows above the page. `children` replaces the routed page. */
export function AppShell({ company, user, banner, children }: { company?: ReactNode; user?: ReactNode; banner?: ReactNode; children?: ReactNode }) {
  const { pathname } = useLocation()
  const current = LINKS.find((link) => pathname === link.to || pathname.startsWith(`${link.to}/`))?.to
  return (
    <FloatingShell brand={{ name: 'PQ Platform', mark: <ShieldCheckIcon /> }} items={LINKS} current={current} lead={company} actions={user}>
      {banner}
      {children ?? <Outlet />}
    </FloatingShell>
  )
}
