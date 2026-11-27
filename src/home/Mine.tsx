import { Link } from 'react-router'
import type { HomeData } from '@/api/home'
import type { Meta, Ticket } from '@/api/tickets'
import { Sparkline } from '@/components/ui/charts'
import { formatDate, formatMinutes, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { StatusBadge } from '@/tickets/badges'
import { Card, Meter, MORE, Quiet } from './parts'

export function Today({ data }: { data: HomeData }) {
  const a = data.attendance
  const line = a.on_leave_today ? 'On approved leave'
    : a.check_in && !a.check_out ? `Working since ${formatTime(a.check_in)}`
    : a.check_in && a.check_out ? `Worked from ${formatTime(a.check_in)} to ${formatTime(a.check_out)}`
    : a.is_weekly_off ? 'Weekly off' : 'Not punched in'
  const dsr = data.dsr_today
  return (
    <Card id="today" title="Today" aside={formatDate(data.date)}>
      <div>
        <p><span className="text-2xl font-semibold tabular-nums">{formatMinutes(a.today_minutes)}</span> <span className="text-sm text-muted-foreground">worked today</span></p>
        <p className="text-sm text-muted-foreground">{line}</p>
      </div>
      {(a.early_line || a.on_time_streak >= 2) && (
        <p className="flex flex-wrap gap-x-4 text-sm font-medium text-success">
          {a.early_line && <span>{a.early_line}</span>}
          {a.on_time_streak >= 2 && <span>{a.on_time_streak}-day on-time streak</span>}
        </p>
      )}
      <div className="grid gap-1">
        <p className="text-sm">{dsr.logged} of {dsr.basis} in your DSR</p>
        <Meter percent={dsr.percent} low={dsr.state === 'low'} />
      </div>
      <p><Link to="/attendance" className={MORE}>{a.check_in && !a.check_out ? 'Check out' : 'My attendance'}</Link></p>
      <p className="text-xs text-muted-foreground">{a.month_label}: {a.present_days} days present, {formatMinutes(a.worked_minutes)} worked</p>
    </Card>
  )
}

function Tickets({ tickets, meta, due }: { tickets: Ticket[]; meta?: Meta; due?: boolean }) {
  return (
    <ul className="divide-y rounded-lg border bg-card px-3">
      {tickets.map((t) => (
        <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
          <span className="font-mono text-xs text-muted-foreground">{t.key}</span>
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
    <Card id="my-tickets" title="My tickets">
      <h3 className="text-sm font-semibold">Assigned to you</h3>
      {data.my_tickets.length === 0 ? <Quiet>No open tickets are assigned to you.</Quiet> : <Tickets tickets={data.my_tickets} meta={meta} />}
      {data.my_ticket_count > 0 && (
        <p><Link to="/tickets?assigned=me" className={MORE}>{data.my_ticket_count === 1 ? 'My ticket in the list' : `All ${data.my_ticket_count} of my tickets`}</Link></p>
      )}
      <h3 className="text-sm font-semibold">Due soon</h3>
      {data.due_soon.length === 0 ? <Quiet>Nothing is due in the next 7 days.</Quiet> : <Tickets tickets={data.due_soon} meta={meta} due />}
    </Card>
  )
}

export function Week({ week }: { week: HomeData['week'] }) {
  return (
    <Card id="week" title="This week" aside={`${week.total}, goal ${week.target} a day`}>
      <ul className="grid grid-cols-7 gap-1.5">
        {week.days.map((d, i) => (
          <li key={i} className="grid justify-items-center gap-1" title={`${d.label}: ${d.hours}`}>
            <span aria-hidden className="flex h-20 w-full max-w-8 items-end overflow-hidden rounded-md bg-secondary">
              <span className={cn('w-full', d.met ? 'bg-success' : 'bg-primary')} style={{ height: `${Math.min(100, Math.max(0, d.percent))}%` }} />
            </span>
            <span aria-hidden className={cn('text-xs', d.today ? 'font-semibold' : 'text-muted-foreground')}>{d.label}</span>
            <span className="sr-only">{d.label}: {d.future ? 'still to come' : d.hours}{d.met && ', goal reached'}{d.today && ', today'}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function Leave({ data }: { data: HomeData }) {
  return (
    <Card id="leave" title="Leave" aside={<Link to="/leave" className={MORE}>My leave</Link>}>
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

export function Pulse({ pulse }: { pulse: HomeData['error_pulse'] }) {
  const change = pulse.delta > 0 ? `${pulse.delta} more than last week` : pulse.delta < 0 ? `${-pulse.delta} fewer than last week` : 'Same as last week'
  return (
    <Card id="pulse" title="Error pulse" aside={<Link to="/errors" className={MORE}>All errors</Link>}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p><span className="text-2xl font-semibold tabular-nums">{pulse.week}</span> <span className="text-sm text-muted-foreground">times this week</span></p>
          <p className={cn('text-sm', pulse.delta > 0 ? 'text-destructive' : pulse.delta < 0 ? 'text-success' : 'text-muted-foreground')}>{change}</p>
        </div>
        <span role="img" aria-label="Errors on each of the last 14 days" className="block h-10 w-40"><Sparkline data={pulse.daily} fill={false} /></span>
      </div>
      <Quiet>
        {pulse.new_week} new {pulse.new_week === 1 ? 'error' : 'errors'}
        {pulse.new_delta !== 0 && ` (${pulse.new_delta > 0 ? '+' : ''}${pulse.new_delta})`}, {pulse.regressed} came back after a fix
      </Quiet>
      {pulse.noisiest.length === 0 ? <Quiet>No errors were reported this week.</Quiet> : (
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
