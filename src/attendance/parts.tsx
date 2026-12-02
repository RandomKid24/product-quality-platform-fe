import type { ReactNode } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import { useMeta, labelOf } from '@/api/tickets'
import type { AttendanceRecord, Correction } from '@/api/attendance'
import { useCan } from '@/api/session'
import { SubNav } from '@/components/SubNav'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/format'
import { officeTimes } from './words'

export function AttendanceHeader({ children }: { children?: ReactNode }) {
  const manager = useCan('manage_attendance')
  return (
    <>
      <PageHeader title="Attendance" className="mb-3"
        actions={children} />
      <SubNav label="Attendance pages" links={[
        { to: '/attendance', label: 'My attendance' },
        { to: '/attendance/corrections', label: 'Corrections' },
        ...(manager ? [{ to: '/attendance/team', label: 'Team' }, { to: '/attendance/timesheet', label: 'Timesheet' }] : []),
      ]} />
    </>
  )
}

/** Lateness and the marks on a day. All worked out by the server. */
export function RecordBadges({ record }: { record: AttendanceRecord }) {
  return (
    <>
      {record.late_band !== 'on_time' && record.late_minutes > 0 && <Badge variant="danger">Late {record.late_minutes}m</Badge>}
      {record.is_stale && <Badge variant="danger">No check-out</Badge>}
      {record.is_edited && <Badge variant="outline">Edited</Badge>}
    </>
  )
}

const TONE = { pending: 'info', approved: 'success', rejected: 'danger', cancelled: 'outline' } as const

/** What is on the day and what is asked for. Reasons and notes are plain text. */
export function CorrectionFacts({ item, who }: { item: Correction; who?: boolean }) {
  const meta = useMeta().data
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-medium">{who && `${item.user.name} · `}{formatDate(item.date)}</p>
        <Badge variant={TONE[item.status] ?? 'outline'}>{labelOf(meta?.correction_statuses, item.status)}</Badge>
      </div>
      <p className="text-sm">Asked: {officeTimes(item.date, item.requested_check_in, item.requested_check_out, item.clear_check_out)}</p>
      <p className="text-xs text-muted-foreground">Before: {officeTimes(item.date, item.original_check_in, item.original_check_out)}</p>
      <p className="text-sm whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">{item.reason}</p>
      {item.decided_by && <p className="text-xs text-muted-foreground">Decided by {item.decided_by.name}{item.decided_at && ` on ${formatDate(item.decided_at)}`}</p>}
      {item.decision_note && <p className="text-xs whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">Note: {item.decision_note}</p>}
    </>
  )
}
