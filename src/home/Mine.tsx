import { Link } from 'react-router'
import type { HomeData } from '@/api/home'
import type { Meta, Ticket } from '@/api/tickets'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { BarChartIcon, BugIcon, CalendarDaysIcon, CheckIcon, TicketIcon } from '@/components/ui/icons'
import { formatDate, formatMinutes } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Priority, StatusBadge } from '@/tickets/badges'
import { Card, Meter, MORE, Quiet } from './parts'

function Tickets({ tickets, meta, due }: { tickets: Ticket[]; meta?: Meta; due?: boolean }) {
  return (
    <ul className="divide-y rounded-lg border bg-card px-3">
      {tickets.map((t) => (
        <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
          <span className="font-mono text-xs text-muted-foreground">{t.key}</span>
          <Priority value={t.priority} options={meta?.ticket_priorities ?? []} />
          <Link to={`/tickets/${t.id}`} className="min-w-0 flex-1 basis-40 font-medium [overflow-wrap:anywhere] hover:underline pointer-coarse:py-2">{t.title}</Link>
          {due && t.deadline ? (
            <span className={cn('text-xs', t.is_overdue ? 'font-semibold text-destructive' : 'text-muted-foreground')}>{t.is_overdue ? 'Overdue, was due' : 'Due'} {formatDate(t.deadline)}</span>
          ) : (
            <StatusBadge value={t.status} options={meta?.ticket_statuses} />
          )}
        </li>
      ))}
    </ul>
  )
}

export function MyTickets({ data, meta }: { data: HomeData; meta?: Meta }) {
  return (
    <Card id="my-tickets" title="My tickets" icon={<TicketIcon />}
      aside={data.my_ticket_count > 0 && <Link to="/tickets?assigned=me" className={MORE}>{data.my_ticket_count === 1 ? 'My ticket in the list' : `All ${data.my_ticket_count} of my tickets`}</Link>}>
      {data.my_tickets.length === 0 && data.due_soon.length === 0 ? (
        <EmptyState className="grow justify-center py-8" icon={<TicketIcon />} title="No open tickets for you" description="Tickets assigned to you, and any due in the next 7 days, show here."
          action={<Button asChild variant="outline" className="bg-card pointer-coarse:h-11"><Link to="/tickets"><TicketIcon /> See all tickets</Link></Button>} />
      ) : (
        <>
          <h3 className="text-sm font-semibold">Assigned to you</h3>
          {data.my_tickets.length === 0 ? <Quiet>No open tickets are assigned to you.</Quiet> : <Tickets tickets={data.my_tickets} meta={meta} />}
          <h3 className="text-sm font-semibold">Due soon</h3>
          {data.due_soon.length === 0 ? <Quiet>Nothing is due in the next 7 days.</Quiet> : <Tickets tickets={data.due_soon} meta={meta} due />}
        </>
      )}
    </Card>
  )
}

/** The week so far, with today's attendance and the month under it. */
export function Week({ data, className }: { data: HomeData; className?: string }) {
  const { week, attendance: a } = data
  return (
    <Card className={className} id="week" title="This week" icon={<BarChartIcon />} aside={`${week.total}, goal ${week.target} a day`}>
      <ul className="grid grid-cols-7 gap-2">
        {week.days.map((d, i) => (
          <li key={i} className="grid justify-items-center gap-1.5" title={`${d.label}: ${d.hours}`}>
            <span aria-hidden className="flex h-32 w-full max-w-14 items-end overflow-hidden rounded-lg bg-secondary">
              <span className={cn('w-full rounded-t-md', d.met ? 'bg-success' : 'bg-primary')} style={{ height: `${Math.min(100, Math.max(0, d.percent))}%` }} />
            </span>
            <span aria-hidden className={cn('text-xs', d.today ? 'rounded-full bg-primary-soft px-2 font-semibold text-foreground' : 'text-muted-foreground')}>{d.label}</span>
            <span aria-hidden className="text-[11px] text-muted-foreground tabular-nums max-sm:hidden">{d.future ? '\u00a0' : d.hours}</span>
            <span className="sr-only">{d.label}: {d.future ? 'still to come' : d.hours}{d.met && ', goal reached'}{d.today && ', today'}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t pt-3 text-sm">
        <p className="text-muted-foreground">{a.month_label}: {a.present_days} {a.present_days === 1 ? 'day' : 'days'} present, {formatMinutes(a.worked_minutes)} worked</p>
        <Link to="/attendance" className={MORE}>{a.check_in && !a.check_out ? 'Check out' : 'My attendance'}</Link>
      </div>
      {(a.early_line || a.on_time_streak >= 2) && (
        <p className="flex flex-wrap gap-x-4 text-sm font-medium text-success">
          {a.early_line && <span>{a.early_line}</span>}
          {a.on_time_streak >= 2 && <span>{a.on_time_streak}-day on-time streak</span>}
        </p>
      )}
    </Card>
  )
}

export function Leave({ data, className }: { data: HomeData; className?: string }) {
  return (
    <Card className={className} id="leave" title="Leave" icon={<CalendarDaysIcon />} aside={<Link to="/leave" className={MORE}>My leave</Link>}>
      {data.leave_balances.length === 0 ? <Quiet>No leave policies are set up yet.</Quiet> : (
        <ul className="grid gap-3">
          {data.leave_balances.map((b, i) => (
            <li key={i} className="grid gap-1 text-sm">
              <p className="flex flex-wrap justify-between gap-2">
                <span className="[overflow-wrap:anywhere]">{b.policy}</span>
                <span className="text-muted-foreground">{b.is_unlimited ? `${b.used} used` : `${b.remaining} of ${b.limit} left`}</span>
              </p>
              {!b.is_unlimited && b.remaining_percent !== null && <Meter percent={b.remaining_percent} />}
            </li>
          ))}
        </ul>
      )}
      {data.pending_leave > 0 && <Quiet>{data.pending_leave} {data.pending_leave === 1 ? 'request' : 'requests'} waiting for approval</Quiet>}
    </Card>
  )
}

export function Pulse({ pulse, className }: { pulse: HomeData['error_pulse']; className?: string }) {
  return (
    <Card className={className} id="pulse" title="Error pulse" icon={<BugIcon />} aside={<Link to="/errors" className={MORE}>All errors</Link>}>
      {(pulse.new_week > 0 || pulse.regressed > 0) && (
        <Quiet>
          {pulse.new_week} new {pulse.new_week === 1 ? 'error' : 'errors'}
          {pulse.new_delta !== 0 && ` (${pulse.new_delta > 0 ? '+' : ''}${pulse.new_delta})`}, {pulse.regressed} came back after a fix
        </Quiet>
      )}
      {pulse.noisiest.length === 0 ? <EmptyState className="grow justify-center py-8" icon={<CheckIcon />} title="No errors this week" description="Errors your products report show here, the noisiest first." /> : (
        <ul className="divide-y rounded-lg border bg-card px-3">
          {pulse.noisiest.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-x-3 py-2.5 text-sm">
              <Link to={`/errors/${g.id}`} className="min-w-0 flex-1 basis-40 font-medium [overflow-wrap:anywhere] hover:underline pointer-coarse:py-2">{g.title}</Link>
              <span className="text-xs text-muted-foreground">{g.product.name}, {g.this_week} {g.this_week === 1 ? 'time' : 'times'}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
