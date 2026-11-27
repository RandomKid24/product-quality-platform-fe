import { useLayoutEffect, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router'
import { FloatingShell } from '@/components/ui/floating-shell'
import { ReceiptIcon, BoxIcon, CalendarDaysIcon, ClipboardListIcon, BugIcon, CalculatorIcon, FileTextIcon, HeartPulseIcon, HomeIcon, MessageSquareIcon, WorkflowIcon, UsersIcon, UserIcon, ShieldCheckIcon, TicketIcon, ClockIcon, IndianRupeeIcon, ServerIcon, KanbanIcon, BarChartIcon, HistoryIcon, PhoneIcon, MailIcon } from '@/components/ui/icons'

// Add a link only when its screen is built.
const LINKS = [
  { to: '/home', label: 'Home', icon: <HomeIcon /> },
  { to: '/attendance', label: 'Attendance', icon: <ClockIcon /> },
  // One area, two names: owners and admins run payroll, everyone else reads their own payslips.
  { to: '/payroll', label: 'Payroll', icon: <IndianRupeeIcon />, managers: true },
  { to: '/payroll/me', label: 'Payslips', icon: <IndianRupeeIcon />, members: true },
  { to: '/dsr', label: 'DSR', icon: <ClipboardListIcon /> },
  { to: '/leave', label: 'Leave', icon: <CalendarDaysIcon /> },
  { to: '/tickets', label: 'Tickets', icon: <TicketIcon /> },
  { to: '/errors', label: 'Errors', icon: <BugIcon /> },
  { to: '/products', label: 'Products', icon: <BoxIcon /> },
  { to: '/projects', label: 'Projects', icon: <KanbanIcon /> },
  { to: '/summary', label: 'Summary', icon: <BarChartIcon /> },
  { to: '/leads', label: 'Leads', icon: <UsersIcon />, managers: true },
  { to: '/costing', label: 'Cost estimates', icon: <CalculatorIcon />, managers: true },
  { to: '/expenses', label: 'Expenses', icon: <ReceiptIcon />, managers: true },
  { to: '/automation', label: 'Automation', icon: <WorkflowIcon /> },
  { to: '/surveys', label: 'Surveys', icon: <MessageSquareIcon /> },
  { to: '/customer-success', label: 'Customer success', icon: <HeartPulseIcon /> },
  { to: '/team', label: 'Team', icon: <UserIcon /> },
  { to: '/reports', label: 'Reports', icon: <FileTextIcon />, managers: true },
  { to: '/servers', label: 'Servers', icon: <ServerIcon />, managers: true },
  { to: '/audit', label: 'Audit log', icon: <HistoryIcon />, managers: true },
  // The whole system's, not one company's: only when the session says platform_admin.
  { to: '/app-users', label: 'App users', icon: <PhoneIcon />, platform: true },
  { to: '/settings/email', label: 'Email settings', icon: <MailIcon />, platform: true },
]

/** `company` and `user` fill the top bar. `banner` shows above the page. `children` replaces the routed page. */
export function AppShell({ company, user, banner, children, manager, platformAdmin }: {
  company?: ReactNode; user?: ReactNode; banner?: ReactNode; children?: ReactNode
  /** An owner or admin. Others do not see the pages only they may open; the server still answers 403. */
  manager?: boolean
  /** May open the whole system's pages in this company. */
  platformAdmin?: boolean
}) {
  const { pathname } = useLocation()
  const shown = LINKS.filter((link) => (manager ? !link.members : !link.managers) && (platformAdmin || !link.platform))
  const current = shown.find((link) => pathname === link.to || pathname.startsWith(`${link.to}/`))?.to
  // The page scrolls inside the shell, not the window, so a new page has to be sent to the top here.
  // Only the path counts: filtering or paging a list keeps its place.
  useLayoutEffect(() => {
    const main = document.getElementById('content')
    if (main) main.scrollTop = 0
  }, [pathname])
  return (
    <FloatingShell brand={{ name: 'PQ Platform', mark: <ShieldCheckIcon /> }} items={shown} current={current} lead={company} actions={user}>
      {banner}
      {children ?? <Outlet />}
    </FloatingShell>
  )
}
