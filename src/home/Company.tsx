import { Link } from 'react-router'
import type { AdminHome, TeamPerson } from '@/api/home'
import { Avatar } from '@/components/ui/avatar'
import { formatDate, formatDateTime, formatMinutes, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Card, Quiet } from './parts'

/** What owners and admins see at the top: the company's open work. */
export function Totals({ admin }: { admin: AdminHome }) {
  const tile = 'rounded-lg border bg-card p-3'
  const figure = 'block text-2xl font-semibold tabular-nums'
  return (
    <section aria-label="Company" className="grid grid-cols-3 gap-3">
      <Link to="/errors" className={cn(tile, 'hover:bg-accent')}><span className="text-xs text-muted-foreground">Open errors</span><span className={figure}>{admin.open_errors}</span></Link>
      <Link to="/tickets" className={cn(tile, 'hover:bg-accent')}><span className="text-xs text-muted-foreground">Open tickets</span><span className={figure}>{admin.open_tickets}</span></Link>
      <p className={tile}><span className="text-xs text-muted-foreground">To approve</span><span className={figure}>{admin.approvals.count}</span></p>
    </section>
  )
}

export function Approvals({ approvals }: { approvals: AdminHome['approvals'] }) {
  return (
    <Card id="approvals" title="Approvals">
      {approvals.items.length === 0 ? <Quiet>Nothing is waiting for you.</Quiet> : (
        <>
          <ul className="divide-y rounded-lg border bg-card px-3">
            {approvals.items.map((a) => (
              <li key={`${a.kind}-${a.id}`} className="grid gap-0.5 py-2.5 text-sm">
                <span className="font-medium [overflow-wrap:anywhere]">{a.who.name}</span>
                <span className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{a.kind === 'leave' ? 'Leave from' : 'Attendance fix for'} {formatDate(a.date)}</span>
                {a.detail && <span className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{a.detail}</span>}
                {!a.can_decide && <span className="text-xs font-medium">Your own request: someone else decides it</span>}
              </li>
            ))}
          </ul>
          {/* Approving is not in this app yet, and neither are the leave and attendance screens. */}
          <Quiet>{approvals.count} waiting.{approvals.count > approvals.items.length && ` Showing ${approvals.items.length}.`}</Quiet>
        </>
      )}
    </Card>
  )
}

const STATE = { in: 'Working', out: 'Checked out', leave: 'On leave', off: 'Day off', not_in: 'Not in yet' }

function when(p: TeamPerson) {
  if (p.check_in) return p.check_out ? `${formatTime(p.check_in)} to ${formatTime(p.check_out)}` : `Since ${formatTime(p.check_in)}`
  return ''
}

function leaveLine(leave: NonNullable<TeamPerson['leave']>) {
  return [
    `${leave.policy} leave`,
    leave.is_half_day && 'half day',
    leave.end_date !== leave.start_date && `to ${formatDate(leave.end_date)}`,
    leave.status === 'pending' && 'waiting for approval',
  ].filter(Boolean).join(', ')
}

export function TeamToday({ team }: { team: AdminHome['team_today'] }) {
  const c = team.counts
  return (
    <Card id="team-today" title="Team today">
      <Quiet>{c.working} working, {c.done} done, {c.leave} on leave, {c.not_in} not in{c.late > 0 && `, ${c.late} late`}</Quiet>
      {team.people.length === 0 ? <Quiet>No team members yet.</Quiet> : (
        <ul className="divide-y rounded-lg border bg-card px-3">
          {team.people.map((p) => (
            <li key={p.id} className="flex items-start gap-2.5 py-2.5 text-sm">
              <span aria-hidden><Avatar name={p.name} /></span>
              <span className="grid min-w-0 gap-0.5">
                <span className="font-medium [overflow-wrap:anywhere]">{p.name}</span>
                <span className="text-xs text-muted-foreground">{STATE[p.state] ?? p.state}{when(p) && `, ${when(p)}`}</span>
                {p.late_minutes > 0 && <span className="text-xs font-semibold text-destructive">{formatMinutes(p.late_minutes)} late</span>}
                {p.leave && <span className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{leaveLine(p.leave)}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

export function Activity({ rows }: { rows: AdminHome['activity'] }) {
  return (
    <Card id="activity" title="Recent activity">
      {rows.length === 0 ? <Quiet>Nothing yet.</Quiet> : (
        <ul tabIndex={0} aria-label="Activity list" className="max-h-96 divide-y overflow-y-auto rounded-lg border bg-card px-3">
          {rows.map((e) => (
            <li key={e.id} className="grid gap-0.5 py-2.5 text-sm">
              {e.target ? (
                <Link to={`/${e.target.type === 'ticket' ? 'tickets' : 'errors'}/${e.target.id}`} className="font-medium [overflow-wrap:anywhere] hover:underline pointer-coarse:py-1">{e.title}</Link>
              ) : (
                <span className="[overflow-wrap:anywhere]">{e.title}</span>
              )}
              <span className="text-xs text-muted-foreground">{e.actor && `${e.actor.name}, `}{formatDateTime(e.created_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
