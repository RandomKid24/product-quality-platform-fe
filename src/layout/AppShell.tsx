import type { Badges } from '@/api/inbox'
import type { Permissions } from '@/api/session'
import { useLayoutEffect, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router'
import { FloatingShell, type FloatingNavItem, type FloatingNavSection, type FloatingShellProps } from '@/components/ui/floating-shell'
import { AlarmClockIcon, ReceiptIcon, BoxIcon, CalendarDaysIcon, ClipboardListIcon, BugIcon, CalculatorIcon, FileTextIcon, HeartPulseIcon, HomeIcon, MessageSquareIcon, WorkflowIcon, UsersIcon, UserIcon, ShieldCheckIcon, TicketIcon, ClockIcon, IndianRupeeIcon, ServerIcon, KanbanIcon, BarChartIcon, HistoryIcon, PhoneIcon, MailIcon, BellIcon, BriefcaseIcon, CalendarIcon, SettingsIcon, EditIcon, TableIcon, UserCheckIcon, ListChecksIcon, SlidersIcon, GlobeIcon, WalletIcon, KeyIcon } from '@/components/ui/icons'

type Who = { permissions?: Permissions | null; platformAdmin?: boolean }
/** Which link shows which of the server's counts. */
const COUNTS: Record<string, [keyof Badges, string]> = {
  '/tickets': ['open_tickets', 'unread'], '/errors': ['open_errors', 'unread'], '/notifications': ['unread_notifications', 'unread'],
  '/attendance/corrections': ['pending_corrections', 'waiting'], '/leads': ['new_leads', 'new'],
}
function counted(sections: FloatingNavSection[], badges: Badges | undefined) {
  if (!badges) return sections
  const add = (link: FloatingNavItem) => {
    const count = COUNTS[link.to]
    return count ? { ...link, badge: { count: badges[count[0]], word: count[1] } } : link
  }
  return sections.map((s) => ({ ...s, entries: s.entries.map((e) => ('items' in e ? { ...e, items: e.items.map(add) } : add(e))) }))
}
const item = (to: string, label: string, icon: ReactNode): FloatingNavItem => ({ to, label, icon })

/** The menu, grouped as the old website groups it. Add a link only when its screen is built. */
function menu({ permissions, platformAdmin }: Who): FloatingNavSection[] {
  /** The link when the session allows it. */
  const when = (allowed: boolean | undefined, ...args: Parameters<typeof item>) => (allowed ? [item(...args)] : [])
  const can: Partial<Permissions> = permissions ?? {}
  const group = (label: string, icon: ReactNode, items: FloatingNavItem[]) => (items.length ? [{ label, icon, items }] : [])
  const team = item('/team', 'Team', <UserIcon />)
  const automation = item('/automation', 'Automation', <WorkflowIcon />)

  const people = [
    ...when(can.manage_attendance, '/attendance/team', 'Team attendance', <UsersIcon />),
    ...when(can.manage_attendance, '/attendance/timesheet', 'Timesheet', <TableIcon />),
    ...when(can.manage_attendance, '/attendance/corrections', 'Corrections', <EditIcon />),
    ...when(can.approve_leave, '/leave/approvals', 'Leave approvals', <UserCheckIcon />),
    ...when(can.manage_leave_policies, '/leave/policies', 'Leave policies', <ListChecksIcon />),
  ]
  const money = [
    ...when(can.manage_payroll, '/payroll', 'Payroll', <IndianRupeeIcon />),
    ...when(can.manage_payroll, '/payroll/profiles', 'Payroll setup', <SlidersIcon />),
    ...when(can.manage_expenses, '/expenses', 'Expenses', <ReceiptIcon />),
    ...when(can.manage_costing, '/costing', 'Cost estimates', <CalculatorIcon />),
  ]
  const system = [
    ...when(can.manage_leads, '/leads', 'Leads', <GlobeIcon />),
    ...when(can.view_reports, '/reports', 'Reports', <FileTextIcon />),
    ...when(can.manage_servers, '/servers', 'Servers', <ServerIcon />),
    // The whole system's, not one company's: only when the session says platform_admin.
    ...when(platformAdmin, '/app-users', 'App users', <PhoneIcon />),
    ...when(platformAdmin, '/settings/email', 'Email settings', <MailIcon />),
    ...when(platformAdmin, '/licences', 'Licences', <KeyIcon />),
    ...when(can.view_audit_log, '/audit', 'Audit log', <HistoryIcon />),
  ]
  // Everyone may open Team and Automation. They sit under Admin for those who have that part of it.
  const admin = [
    ...group('People', <UsersIcon />, people.length && can.manage_team ? [...people, team] : people),
    ...group('Money', <IndianRupeeIcon />, money),
    ...group('System', <SettingsIcon />, system.length ? [...system, automation] : []),
  ]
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
      item('/reminders', 'Reminders', <AlarmClockIcon />),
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
      ...(people.length && can.manage_team ? [] : [team]),
      ...(system.length ? [] : [automation]),
    ],
  }
  return admin.length ? [workspace, { title: 'Admin', entries: admin }] : [workspace]
}

/** `company` and `user` fill the top bar. `banner` shows above the page. `children` replaces the routed page. */
export function AppShell({ company, search, user, banner, children, permissions, platformAdmin, badges, footer }: {
  company?: ReactNode; search?: ReactNode; user?: ReactNode; banner?: ReactNode; children?: ReactNode
  /** What the session allows. Links the person may not use are not shown; the server still answers 403. */
  permissions?: Permissions | null
  /** The numbers beside the menu links. */
  badges?: Badges
  /** The bottom of the menu. */
  footer?: FloatingShellProps['footer']
  /** May open the whole system's pages in this company. */
  platformAdmin?: boolean
}) {
  const { pathname } = useLocation()
  const sections = counted(menu({ permissions, platformAdmin }), badges)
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
    <FloatingShell brand={{ name: 'PQ Platform', mark: <ShieldCheckIcon /> }} sections={sections} current={current} lead={company} search={search} actions={user} footer={footer}>
      {banner}
      {children ?? <Outlet />}
    </FloatingShell>
  )
}
