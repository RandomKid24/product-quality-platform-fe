import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { usePunch, useMyAttendance, type AttendanceRecord, type MyAttendance } from '@/api/attendance'
import { useSession, useCan } from '@/api/session'
import { listQuery } from '@/api/tickets'
import { AttendanceHeader, CorrectionFacts, RecordBadges } from '@/attendance/parts'
import { CheckOutDialog } from '@/attendance/CheckOutDialog'
import { AskDialog } from '@/attendance/CorrectionDialogs'
import { RecordDialog } from '@/attendance/RecordDialog'
import { officeTime, officeTimes, stateWord, weekdayList, weekdayOf } from '@/attendance/words'
import { DateBox } from '@/components/DateBox'
import { LoadingRows } from '@/components/list'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CalendarCheckIcon, ChevronLeftIcon, ClockIcon, EditIcon, LogInIcon, LogOutIcon, SendIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { formatDate, formatMinutes, formatTime, todayInIndia } from '@/lib/format'
import { cn } from '@/lib/utils'
import { showError } from '@/tickets/notices'

const STATE_TONE: Record<string, string> = {
  full: 'bg-success/15', part: 'bg-info/15', open: 'bg-info/15', stale: 'bg-destructive/15', leave: 'bg-primary/10', rest: 'bg-muted',
}

function Today({ data }: { data: MyAttendance }) {
  const punch = usePunch()
  const [notes, setNotes] = useState('')
  const today = data.today
  const inNow = !!today?.check_in
  const over = !!today?.check_out
  /** The check-out box: asking, or showing the day the server saved. */
  const [leaving, setLeaving] = useState<{ done: AttendanceRecord | null } | null>(null)
  const send = () => {
    if (punch.isPending) return
    punch.mutate(notes.trim(), {
      // The server says what happened, including when nothing did.
      onSuccess: (done) => {
        const happened = done.action === 'checked_in' || done.action === 'checked_out'
        if (happened) {
          toast.success(done.message)
          setNotes('')
        } else toast.info(done.message)
        // Only a real check-out gets the receipt; anything else closes the box.
        setLeaving((box) => (box && done.action === 'checked_out' ? { done: done.today } : null))
      },
      onError: (error) => {
        setLeaving(null)
        showError(error)
      },
    })
  }
  return (
    <section aria-label="Today" className={cn(glass, 'grid gap-3 p-4')}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Today</h2>
          <p className="text-2xl font-semibold">{formatMinutes(today?.worked_minutes ?? 0)}</p>
          <p className="text-sm text-muted-foreground">
            {today?.check_in ? officeTimes(today.date, today.check_in, today.check_out) : data.is_off_today ? 'Weekly off' : 'Not punched in'}
          </p>
          {data.day_ends_at && !today?.check_out && <p className="text-sm text-muted-foreground">Full day at {formatTime(data.day_ends_at)}</p>}
        </div>
        {today && <div className="flex flex-wrap gap-1"><RecordBadges record={today} /></div>}
      </div>
      {over && data.can_punch && <p className="text-sm font-medium text-success">You are done for today.</p>}
      {data.can_punch && !over && (
        <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => {
          e.preventDefault()
          // Checking in is one press. Checking out asks first.
          if (inNow) setLeaving({ done: null })
          else send()
        }}>
          <div className="min-w-48 flex-1">
            <Field label="Note (optional)"><Input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={255} autoComplete="off" className="bg-card pointer-coarse:h-11" /></Field>
          </div>
          <Button type="submit" loading={punch.isPending} disabled={punch.isPending} className="pointer-coarse:h-11">
            {inNow ? <><LogOutIcon /> Check out</> : <><LogInIcon /> Check in</>}
          </Button>
        </form>
      )}
      {leaving && <CheckOutDialog data={data} done={leaving.done} busy={punch.isPending} onConfirm={send} onClose={() => setLeaving(null)} />}
    </section>
  )
}

function Week({ data }: { data: MyAttendance }) {
  return (
    <section aria-labelledby="week-title" className={cn(glass, 'grid content-start gap-3 p-4')}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="week-title" className="text-sm font-semibold">This week</h2>
        <p className="text-sm tabular-nums">{data.week_total}</p>
      </div>
      <ul className="grid gap-2">
        {data.week.map((day) => (
          <li key={day.date} className={cn('grid grid-cols-[3rem_1fr_auto] items-center gap-3 text-sm', day.is_today && 'font-semibold')}>
            <span>{weekdayOf(day.date)}</span>
            <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(day.pct, 100)}%` }} />
            </span>
            <span className="min-w-20 text-right text-xs text-muted-foreground tabular-nums">{day.state === 'worked' ? day.formatted : stateWord(day.state)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function NewCorrection({ onClick }: { onClick: () => void }) {
  return <Button variant="outline" size="sm" className="bg-card pointer-coarse:h-11" onClick={onClick}><CalendarCheckIcon /> New correction</Button>
}

const COUNTS: [string, string][] = [['full', 'Full days'], ['part', 'Short days'], ['open', 'On the clock'], ['stale', 'No check-out'], ['leave', 'On leave'], ['none', 'No punch']]

function Month({ data }: { data: MyAttendance }) {
  const s = data.summary
  return (
    <section aria-labelledby="month-title" className={cn(glass, 'grid content-start gap-3 p-4')}>
      <h2 id="month-title" className="text-sm font-semibold">Month</h2>
      <p className="text-sm">{s.present_days} days present, {s.total} worked, {s.average} a day on average</p>
      <ol aria-label="Days of the month" className="grid grid-cols-7 gap-1 text-center text-xs tabular-nums">
        {Array.from({ length: s.leading_blanks }, (_, i) => <li key={`blank-${i}`} aria-hidden />)}
        {s.cells.map((cell) => (
          <li key={cell.day} title={cell.title} className={cn('rounded-md py-1.5', STATE_TONE[cell.state], cell.is_today && 'ring-1 ring-primary', ['future', 'none'].includes(cell.state) && 'text-muted-foreground')}>
            <span aria-hidden>{cell.day}</span><span className="sr-only">{cell.title}</span>
          </li>
        ))}
      </ol>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {COUNTS.filter(([key]) => s.counts[key]).map(([key, label]) => (
          <span key={key} className="flex items-center gap-1.5"><span aria-hidden className={cn('size-3 rounded-sm border', STATE_TONE[key])} />{label}: {s.counts[key]}</span>
        ))}
      </p>
    </section>
  )
}

export function Attendance() {
  const [params, setParams] = useSearchParams()
  const session = useSession().data
  const mine = useMyAttendance(listQuery(params, ['month', 'user_id']))
  const [asking, setAsking] = useState<string | null>(null)
  const [editing, setEditing] = useState<AttendanceRecord | null>(null)
  const data = mine.data
  const own = !!data && data.person.id === session?.user.id
  const manages = useCan('manage_attendance')
  const canEdit = !own && manages
  const setMonth = (month: string) => setParams((now) => { const next = new URLSearchParams(now); next.set('month', month); return next })

  return (
    <div>
      <AttendanceHeader />
      {!data ? (
        mine.isError
          ? <ErrorState title="Could not load attendance" description={mine.error.message}><Button onClick={() => void mine.refetch()}>Try again</Button></ErrorState>
          : <LoadingRows label="Loading attendance" />
      ) : (
        <div className="grid gap-3">
          {!own && params.get('user_id') && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">{data.person.name}</h2>
              <Button asChild variant="ghost" size="sm"><Link to="/attendance/team"><ChevronLeftIcon /> Team</Link></Button>
            </div>
          )}
          {own && <Today data={data} />}
          {own && data.missing_checkouts.length > 0 && (
            <section aria-labelledby="missing-title" className={cn(glass, 'grid gap-2 p-4')}>
              <h2 id="missing-title" className="text-sm font-semibold">Days with no check-out</h2>
              <ul className="grid gap-2">
                {data.missing_checkouts.map((day) => (
                  <li key={day.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    {formatDate(day.date)}
                    <Button variant="outline" size="sm" className="pointer-coarse:h-11" onClick={() => setAsking(day.date)}><SendIcon /> Ask for a correction</Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className="text-sm text-muted-foreground">
            Shift {data.shift.start_time.slice(0, 5)} to {data.shift.end_time.slice(0, 5)}, {data.shift.break_minutes} min break. Weekly off: {weekdayList(data.shift.weekly_off_days)}.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <Week data={data} />
            <Month data={data} />
          </div>
          <section aria-labelledby="records-title" className="grid gap-2">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 id="records-title" className="text-sm font-semibold">Days</h2>
              <DateBox type="month" label="Month" value={params.get('month') ?? data.month} onDone={setMonth} />
            </div>
            <div className={cn(glass, 'overflow-hidden')}>
              {data.records.length === 0 ? (
                <EmptyState icon={<ClockIcon />} title="No punches this month" description="Days appear here after a check-in." />
              ) : (
                <ul aria-label="Days" className="divide-y">
                  {data.records.map((record) => (
                    <li key={record.id} aria-label={formatDate(record.date)} className="flex flex-wrap items-center justify-between gap-2 p-4">
                      <div className="grid min-w-0 gap-1">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">{weekdayOf(record.date)}, {formatDate(record.date)} <RecordBadges record={record} /></p>
                        <p className="text-sm text-muted-foreground">
                          in {record.check_in ? officeTime(record.date, record.check_in) : 'not set'}, out {record.check_out ? officeTime(record.date, record.check_out) : 'not set'} · {formatMinutes(record.worked_minutes)}
                        </p>
                        {record.notes && <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{record.notes}</p>}
                      </div>
                      {own && <Button variant="ghost" size="sm" className="pointer-coarse:h-11" aria-label={`Ask to correct ${formatDate(record.date)}`} onClick={() => setAsking(record.date)}><SendIcon /> Correct</Button>}
                      {canEdit && <Button variant="outline" size="sm" className="pointer-coarse:h-11" aria-label={`Edit ${formatDate(record.date)}`} onClick={() => setEditing(record)}><EditIcon /> Edit</Button>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
          {own && (
            <section aria-labelledby="mine-title" className="grid gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="mine-title" className="text-sm font-semibold">Latest corrections</h2>
                {/* With nothing to list, the button sits in the empty box instead. */}
                {data.corrections.length > 0 && <NewCorrection onClick={() => setAsking(todayInIndia())} />}
              </div>
              {data.corrections.length === 0 ? (
                <EmptyState
                  icon={<CalendarCheckIcon />}
                  title="No corrections"
                  description="If a check-in or check-out time is wrong, ask for it to be corrected."
                  action={<NewCorrection onClick={() => setAsking(todayInIndia())} />}
                />
              ) : (
                <>
                  <ul aria-label="Latest corrections" className={cn(glass, 'divide-y')}>
                    {data.corrections.map((item) => <li key={item.id} className="grid gap-1 p-4"><CorrectionFacts item={item} /></li>)}
                  </ul>
                  <Link to="/attendance/corrections" className="justify-self-start text-sm font-medium underline-offset-4 hover:underline pointer-coarse:inline-block pointer-coarse:py-2">All corrections</Link>
                </>
              )}
            </section>
          )}
        </div>
      )}
      {asking && <AskDialog date={asking} onClose={() => setAsking(null)} />}
      {editing && data && <RecordDialog target={{ userId: data.person.id, name: data.person.name, date: editing.date, recordId: editing.id }} onClose={() => setEditing(null)} />}
    </div>
  )
}
