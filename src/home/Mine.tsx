import { Link } from 'react-router'
import type { HomeData } from '@/api/home'
import type { Meta, Ticket } from '@/api/tickets'
import { BarList } from '@/components/ui/bar-list'
import { Button } from '@/components/ui/button'
import { Sparkline } from '@/components/ui/charts'
import { ProgressRing } from '@/components/ui/progress-ring'
import { EmptyState } from '@/components/ui/empty-state'
import { BarChartIcon, BugIcon, CalendarDaysIcon, CheckIcon, ClipboardIcon, TicketIcon } from '@/components/ui/icons'
import { formatDate, formatMinutes } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Priority, StatusBadge } from '@/tickets/badges'
import { Card, MORE, Quiet } from './parts'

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
          {data.my_tickets.length > 0 && <Tickets tickets={data.my_tickets.slice(0, 3)} meta={meta} />}
          {data.due_soon.length > 0 && (
            <>
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Due soon</h3>
              <Tickets tickets={data.due_soon} meta={meta} due />
            </>
          )}
        </>
      )}
    </Card>
  )
}

/** The week so far, with today's attendance and the month under it. */
export function Week({ data, className }: { data: HomeData; className?: string }) {
  const { week, attendance: a } = data
  return (
    <Card className={className} id="week" title="This week" icon={<BarChartIcon />} aside={`${week.total} of ${week.target} a day`}>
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
        <p className="text-muted-foreground">{a.month_label}: {a.present_days}d, {formatMinutes(a.worked_minutes)}</p>
        <Link to="/attendance" className={MORE}>{a.check_in && !a.check_out ? 'Check out' : 'My attendance'}</Link>
      </div>
    </Card>
  )
}

export function Leave({ data, className }: { data: HomeData; className?: string }) {
  return (
    <Card className={className} id="leave" title="Leave" icon={<CalendarDaysIcon />} aside={<Link to="/leave" className={MORE}>My leave</Link>}>
      {data.leave_balances.length === 0 ? <Quiet>No leave policies yet.</Quiet> : (
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-4">
          {data.leave_balances.map((b, i) => (
            <li key={i} className="grid justify-items-center gap-1.5 text-center">
              {b.is_unlimited || b.remaining_percent === null ? (
                <span className="grid size-20 place-items-center rounded-full border-4 border-secondary text-lg font-semibold tabular-nums" aria-label={`${b.policy}: ${b.used} used`}>{b.used}</span>
              ) : (
                <ProgressRing value={b.remaining_percent} size={80} aria-label={`${b.policy}: ${b.remaining} of ${b.limit} left`}>
                  <span className="text-lg font-semibold tabular-nums">{b.remaining}</span>
                </ProgressRing>
              )}
              <span className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{b.policy}{b.is_unlimited ? ' · used' : ` · of ${b.limit}`}</span>
            </li>
          ))}
        </ul>
      )}
      {data.pending_leave > 0 && <Quiet>{data.pending_leave} waiting for approval</Quiet>}
    </Card>
  )
}

export function Pulse({ pulse, className }: { pulse: HomeData['error_pulse']; className?: string }) {
  return (
    <Card className={className} id="pulse" title="Error pulse" icon={<BugIcon />} aside={<Link to="/errors" className={MORE}>All errors</Link>}>
      {pulse.noisiest.length === 0 ? <EmptyState className="grow justify-center py-8" icon={<CheckIcon />} title="No errors this week" /> : (
        <>
          {pulse.daily.some(Boolean) && <Sparkline data={pulse.daily} className="h-14 w-full text-destructive" />}
          <BarList items={pulse.noisiest.map((g) => ({ label: g.title, value: g.this_week, href: `/errors/${g.id}` }))} />
          {(pulse.new_week > 0 || pulse.regressed > 0) && <Quiet>{pulse.new_week} new, {pulse.regressed} came back</Quiet>}
        </>
      )}
    </Card>
  )
}

/** Today's DSR hours as a ring. The server works out the percent and the state. */
export function Dsr({ data, className }: { data: HomeData; className?: string }) {
  const d = data.dsr_today
  const state = d.state === 'ok' ? { text: 'On track', tone: 'text-success' } : d.state === 'mid' ? { text: 'Keep going', tone: 'text-warning' } : { text: d.percent <= 0 ? 'Not submitted yet' : 'Behind', tone: 'text-destructive' }
  return (
    <Card className={className} id="dsr" title="DSR today" icon={<ClipboardIcon />} aside={<Link to="/dsr" className={MORE}>Open</Link>}>
      <div className="flex flex-1 items-center gap-5">
        <ProgressRing value={d.percent} size={112} aria-label={`DSR: ${d.logged} of ${d.basis}`} className={d.state === 'low' ? 'text-destructive' : d.state === 'mid' ? 'text-warning' : 'text-success'}>
          <span className="text-2xl font-semibold tabular-nums">{Math.round(d.percent)}%</span>
        </ProgressRing>
        <p className="grid gap-1 text-sm">
          <span className={cn('text-xs font-semibold tracking-wide uppercase', state.tone)}>{state.text}</span>
          <span className="text-2xl leading-7 font-semibold tabular-nums">{d.logged}</span>
          <span className="text-muted-foreground">of {d.basis} {d.basis_word}</span>
        </p>
      </div>
      <Button asChild variant={d.percent <= 0 ? 'primary' : 'outline'} size="sm" className={cn('justify-self-start', d.percent > 0 && 'bg-card')}>
        <Link to="/dsr"><ClipboardIcon /> {d.percent <= 0 ? "Write today's DSR" : 'Add to today'}</Link>
      </Button>
    </Card>
  )
}
