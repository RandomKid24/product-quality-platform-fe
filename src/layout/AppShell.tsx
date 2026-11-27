import { useLayoutEffect, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router'
import { FloatingShell, type FloatingNavItem, type FloatingNavSection } from '@/components/ui/floating-shell'
import { ReceiptIcon, BoxIcon, CalendarDaysIcon, ClipboardListIcon, BugIcon, CalculatorIcon, FileTextIcon, HeartPulseIcon, HomeIcon, MessageSquareIcon, WorkflowIcon, UsersIcon, UserIcon, ShieldCheckIcon, TicketIcon, ClockIcon, IndianRupeeIcon, ServerIcon, KanbanIcon, BarChartIcon, HistoryIcon, PhoneIcon, MailIcon, BellIcon, BriefcaseIcon, CalendarIcon, SettingsIcon, EditIcon, TableIcon, UserCheckIcon, ListChecksIcon, SlidersIcon, GlobeIcon, WalletIcon } from '@/components/ui/icons'

type Who = { manager?: boolean; platformAdmin?: boolean }
const item = (to: string, label: string, icon: ReactNode): FloatingNavItem => ({ to, label, icon })

/** The menu, grouped as the old website groups it. Add a link only when its screen is built. */
function menu({ manager, platformAdmin }: Who): FloatingNavSection[] {
  const team = item('/team', 'Team', <UserIcon />)
  const automation = item('/automation', 'Automation', <WorkflowIcon />)
  const workspace: FloatingNavSection = {
    title: 'Workspace',
    entries: [
      item('/home', 'Home', <HomeIcon />),
      item('/projects', 'Projects', <KanbanIcon />),
      item('/products', 'Products', <BoxIcon />),
      item('/tickets', 'Tickets', <TicketIcon />),
      item('/errors', 'Errors', <BugIcon />),
      { label: 'Feedback', icon: <MessageSquareIcon />, items: [item('/surveys', 'Surveys', <MessageSquareIcon />), item('/customer-success', 'Customer success', <HeartPulseIcon />)] },
      item('/notifications', 'Notifications', <BellIcon />),
      {
        label: 'My work', icon: <BriefcaseIcon />,
        items: [
          item('/attendance', 'Attendance', <ClockIcon />),
          item('/leave', 'Leave', <CalendarDaysIcon />),
          item('/leave/calendar', 'Calendar', <CalendarIcon />),
          item('/dsr', 'DSR', <ClipboardListIcon />),
          item('/payroll/me', 'Payslips', <WalletIcon />),
        ],
      },
      item('/summary', 'Activity summary', <BarChartIcon />),
      // Everyone may open these two; owners and admins find them under Admin.
      ...(manager ? [] : [team, automation]),
    ],
  }
  if (!manager) return [workspace]
  return [workspace, {
    title: 'Admin',
    entries: [
      {
        label: 'People', icon: <UsersIcon />,
        items: [
          item('/attendance/team', 'Team attendance', <UsersIcon />),
          item('/attendance/timesheet', 'Timesheet', <TableIcon />),
          item('/attendance/corrections', 'Corrections', <EditIcon />),
          item('/leave/approvals', 'Leave approvals', <UserCheckIcon />),
          item('/leave/policies', 'Leave policies', <ListChecksIcon />),
          team,
        ],
      },
      {
        label: 'Money', icon: <IndianRupeeIcon />,
        items: [
          item('/payroll', 'Payroll', <IndianRupeeIcon />),
          item('/payroll/profiles', 'Payroll setup', <SlidersIcon />),
          item('/expenses', 'Expenses', <ReceiptIcon />),
          item('/costing', 'Cost estimates', <CalculatorIcon />),
        ],
      },
      {
        label: 'System', icon: <SettingsIcon />,
        items: [
          item('/leads', 'Leads', <GlobeIcon />),
          item('/reports', 'Reports', <FileTextIcon />),
          item('/servers', 'Servers', <ServerIcon />),
          // The whole system's, not one company's: only when the session says platform_admin.
          ...(platformAdmin ? [item('/app-users', 'App users', <PhoneIcon />), item('/settings/email', 'Email settings', <MailIcon />)] : []),
          item('/audit', 'Audit log', <HistoryIcon />),
          automation,
        ],
      },
    ],
  }]
}

/** `company` and `user` fill the top bar. `banner` shows above the page. `children` replaces the routed page. */
export function AppShell({ company, search, user, banner, children, manager, platformAdmin }: {
  company?: ReactNode; search?: ReactNode; user?: ReactNode; banner?: ReactNode; children?: ReactNode
  /** An owner or admin. Others do not see the pages only they may open; the server still answers 403. */
  manager?: boolean
  /** May open the whole system's pages in this company. */
  platformAdmin?: boolean
}) {
  const { pathname } = useLocation()
  const sections = menu({ manager, platformAdmin })
  // The most exact link wins: on /attendance/team it is "Team attendance", not "Attendance".
  const current = sections
    .flatMap((section) => section.entries.flatMap((entry) => ('items' in entry ? entry.items : [entry])))
    .filter((link) => pathname === link.to || pathname.startsWith(`${link.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0]?.to
  // The page scrolls inside the shell, not the window, so a new page has to be sent to the top here.
  // Only the path counts: filtering or paging a list keeps its place.
  useLayoutEffect(() => {
    const main = document.getElementById('content')
    if (main) main.scrollTop = 0
  }, [pathname])
  return (
    <FloatingShell brand={{ name: 'PQ Platform', mark: <ShieldCheckIcon /> }} sections={sections} current={current} lead={company} search={search} actions={user}>
      {banner}
      {children ?? <Outlet />}
    </FloatingShell>
  )
}
