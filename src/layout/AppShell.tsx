import { useLayoutEffect, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router'
import { FloatingShell } from '@/components/ui/floating-shell'
import { BugIcon, HeartPulseIcon, HomeIcon, MessageSquareIcon, WorkflowIcon, ShieldCheckIcon, TicketIcon } from '@/components/ui/icons'

// Add a link only when its screen is built.
const LINKS = [
  { to: '/home', label: 'Home', icon: <HomeIcon /> },
  { to: '/tickets', label: 'Tickets', icon: <TicketIcon /> },
  { to: '/errors', label: 'Errors', icon: <BugIcon /> },
  { to: '/automation', label: 'Automation', icon: <WorkflowIcon /> },
  { to: '/surveys', label: 'Surveys', icon: <MessageSquareIcon /> },
  { to: '/customer-success', label: 'Customer success', icon: <HeartPulseIcon /> },
]

/** `company` and `user` fill the top bar. `banner` shows above the page. `children` replaces the routed page. */
export function AppShell({ company, user, banner, children }: { company?: ReactNode; user?: ReactNode; banner?: ReactNode; children?: ReactNode }) {
  const { pathname } = useLocation()
  const current = LINKS.find((link) => pathname === link.to || pathname.startsWith(`${link.to}/`))?.to
  // The page scrolls inside the shell, not the window, so a new page has to be sent to the top here.
  // Only the path counts: filtering or paging a list keeps its place.
  useLayoutEffect(() => {
    const main = document.getElementById('content')
    if (main) main.scrollTop = 0
  }, [pathname])
  return (
    <FloatingShell brand={{ name: 'PQ Platform', mark: <ShieldCheckIcon /> }} items={LINKS} current={current} lead={company} actions={user}>
      {banner}
      {children ?? <Outlet />}
    </FloatingShell>
  )
}
