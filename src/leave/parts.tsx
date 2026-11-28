import type { ReactNode } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import type { LeaveItem } from '@/api/leave'
import { useCan } from '@/api/session'
import { labelOf, useMeta } from '@/api/tickets'
import { SubNav } from '@/components/SubNav'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/format'
import { dateRange, days } from './words'

/** The title and the links between the leave pages. Which ones show follows the server; it still answers 403. */
export function LeaveHeader({ children }: { children?: ReactNode }) {
  const approver = useCan('approve_leave')
  const policies = useCan('manage_leave_policies')
  return (
    <>
      <PageHeader title="Leave" className="mb-3"
        actions={children} />
      <SubNav label="Leave pages" links={[
        { to: '/leave', label: 'My leave' },
        { to: '/leave/calendar', label: 'Team calendar' },
        ...(approver ? [{ to: '/leave/approvals', label: 'Approvals' }] : []),
        ...(policies ? [{ to: '/leave/policies', label: 'Leave types' }] : []),
      ]} />
    </>
  )
}

const TONE = { pending: 'info', approved: 'success', rejected: 'danger', cancelled: 'outline' } as const

export function StatusBadge({ status }: { status: LeaveItem['status'] }) {
  const meta = useMeta().data
  return <Badge variant={TONE[status] ?? 'outline'}>{labelOf(meta?.leave_statuses, status)}</Badge>
}

/** What was asked, what it costs and, once decided, by whom. Reasons and notes are plain text. */
export function LeaveFacts({ item }: { item: LeaveItem }) {
  return (
    <>
      <p className="text-sm">{dateRange(item)} · {item.policy.name} · {days(item.days)} ({item.paid_days} paid, {item.unpaid_days} unpaid)</p>
      {item.reason && <p className="text-sm whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">{item.reason}</p>}
      {item.decided_by && <p className="text-xs text-muted-foreground">Decided by {item.decided_by.name}{item.decided_at && ` on ${formatDate(item.decided_at)}`}</p>}
      {item.decision_note && <p className="text-xs whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">Note: {item.decision_note}</p>}
    </>
  )
}
