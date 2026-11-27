import { useLeaveCalendar, type CalendarDay } from '@/api/leave'
import { listQuery } from '@/api/tickets'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/ui/icons'
import { SkeletonText } from '@/components/ui/skeleton'
import { addDays, formatDate, todayInIndia } from '@/lib/format'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { LeaveHeader } from '@/leave/parts'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** "2026-11" as "Nov 2026". */
const monthName = (month: string) => formatDate(`${month}-01`).replace(/^\d+ /, '')
const shiftMonth = (month: string, by: 1 | -1) => addDays(`${month}-${by === 1 ? '28' : '01'}`, by === 1 ? 4 : -1).slice(0, 7)
const busy = (d: CalendarDay) => d.in_month && (d.entries.length > 0 || !!d.holiday)

function Cell({ day, team }: { day: CalendarDay; team: number }) {
  return (
    <li aria-label={formatDate(day.date)} aria-current={day.is_today ? 'date' : undefined}
      // On a phone only the days with something on them are listed.
      className={cn('grid content-start gap-1 bg-card p-2 text-xs md:min-h-24', !busy(day) && 'max-md:hidden', (!day.in_month || day.is_weekend) && 'bg-secondary/60', !day.in_month && 'text-muted-foreground')}>
      <p className={cn('tabular-nums', day.is_today && 'font-bold underline underline-offset-4')}>
        <span className="md:hidden">{formatDate(day.date)}</span>
        <span className="max-md:hidden">{Number(day.date.slice(8))}</span>
      </p>
      {day.holiday && <p className="font-medium [overflow-wrap:anywhere]">Holiday: {day.holiday}</p>}
      {day.off_count > 0 && <p className="text-muted-foreground">{day.off_count} of {team} off</p>}
      {day.entries.map((e) => (
        <p key={`${e.user_id}-${e.status}`} className={cn('rounded border px-1 py-0.5 [overflow-wrap:anywhere]', e.status === 'pending' && 'border-dashed')}>
          {e.name}
          {[e.policy, e.half ? 'half day' : '', e.status === 'pending' ? 'waiting' : ''].filter(Boolean).map((word) => <span key={word} className="text-muted-foreground"> · {word}</span>)}
        </p>
      ))}
    </li>
  )
}

export function LeaveCalendar() {
  const { params, change } = useListFilters([])
  const calendar = useLeaveCalendar(listQuery(params, ['month']))
  const data = calendar.data
  const thisMonth = todayInIndia().slice(0, 7)
  const month = params.get('month') || data?.month || thisMonth
  const goTo = (next: string) => change({ month: next === thisMonth ? '' : next })
  const days = data?.weeks.flat() ?? []

  return (
    <div className="mx-auto max-w-6xl">
      <LeaveHeader />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon" className="bg-card pointer-coarse:size-11" aria-label="Previous month" onClick={() => goTo(shiftMonth(data?.month ?? month, -1))}><ChevronLeftIcon /></Button>
        <h2 aria-live="polite" className="min-w-28 text-center text-base font-semibold">{monthName(data?.month ?? thisMonth)}</h2>
        <Button variant="outline" size="icon" className="bg-card pointer-coarse:size-11" aria-label="Next month" onClick={() => goTo(shiftMonth(data?.month ?? month, 1))}><ChevronRightIcon /></Button>
        {month !== thisMonth && <Button variant="ghost" className="pointer-coarse:h-11" onClick={() => goTo(thisMonth)}>This month</Button>}
      </div>
      {calendar.isError ? (
        <ErrorState title="Could not load the calendar" description={calendar.error.message}><Button onClick={() => void calendar.refetch()}>Try again</Button></ErrorState>
      ) : !data ? (
        <div role="status" aria-label="Loading the calendar" className={cn(glass, 'p-4')}><SkeletonText lines={8} /></div>
      ) : (
        <div aria-busy={calendar.isPlaceholderData} className={cn('grid gap-2', calendar.isPlaceholderData && 'opacity-60')}>
          {!days.some(busy) && <p className="text-sm text-muted-foreground">Nobody is off this month, and there are no holidays.</p>}
          <div aria-hidden className="hidden grid-cols-7 text-xs text-muted-foreground md:grid">{WEEKDAYS.map((d) => <p key={d} className="px-2">{d}</p>)}</div>
          <ul className={cn('grid gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-7', !days.some(busy) && 'max-md:hidden')}>
            {days.map((d) => <Cell key={d.date} day={d} team={data.team} />)}
          </ul>
        </div>
      )}
    </div>
  )
}
