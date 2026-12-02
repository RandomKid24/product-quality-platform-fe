import { useEffect, useState } from 'react'
import { AskDialog } from '@/attendance/CorrectionDialogs'
import { Link } from 'react-router'
import type { HomeData } from '@/api/home'
import type { MyAttendance } from '@/api/attendance'
import { CheckOutDialog } from '@/attendance/CheckOutDialog'
import { usePunchFlow } from '@/attendance/usePunchFlow'
import { Button } from '@/components/ui/button'
import { glass } from '@/components/ui/floating-shell'
import { CheckIcon, LogInIcon, LogOutIcon, SendIcon, StickyNoteIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { formatMinutes, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

/** The punch card on the attendance page. Home puts the same thing in its banner. */
export function Today({ data, home }: { data?: MyAttendance; home?: HomeData }) {
  const flow = usePunchFlow(data)
  const { punch, notes, setNotes, noting, setNoting, leaving, setLeaving, send, press, inNow, over, action } = flow
  const today = data?.today
  const a = home?.attendance
  const dsr = home?.dsr_today
  const worked = today?.worked_minutes ?? a?.today_minutes ?? 0
  const day = home?.date ?? today?.date
  const now = useSecond()
  const [fixing, setFixing] = useState(false)
  const state = over ? 'done' : inNow ? 'working' : 'idle'
  const inAt = a?.check_in ?? today?.check_in
  const outAt = a?.check_out ?? today?.check_out
  const off = data?.is_off_today || a?.is_weekly_off || a?.on_leave_today
  const slot = 'font-mono text-xl leading-6 font-semibold tabular-nums'
  return (
    <section aria-label="Today" className={cn(glass, 'relative grid h-full grid-cols-[1fr_auto] gap-x-4 p-0', state === 'working' && 'border-primary/40')}>
      {/* The tear-off edge: two cut-outs and a dashed line, like a time-clock slip. */}
      <span aria-hidden className="absolute top-[-9px] right-[calc(7rem-9px)] size-[18px] rounded-full border border-t-transparent bg-background" />
      <span aria-hidden className="absolute bottom-[-9px] right-[calc(7rem-9px)] size-[18px] rounded-full border border-b-transparent bg-background" />
      <div className="grid min-w-0 content-between gap-2 p-4 pr-0">
        <div className="flex items-baseline justify-between gap-2 text-muted-foreground">
          <p className="text-[11px] font-semibold tracking-[0.14em] uppercase">{day ? dayName.format(new Date(`${day}T12:00:00+05:30`)) : 'Today'}</p>
          <p className="font-mono text-xs font-medium tabular-nums" aria-hidden title="Office time now">{clock.format(now)}</p>
        </div>
        <dl className="grid gap-1.5">
          <div className="flex items-baseline gap-3 border-b border-dashed pb-1.5">
            <dt className="w-8 text-[11px] font-semibold tracking-wider text-muted-foreground">IN</dt>
            <dd className={cn(slot, !inAt && 'text-muted-foreground/60')}>{inAt ? formatTime(inAt) : off ? 'off' : '-- : --'}</dd>
          </div>
          <div className="relative flex items-baseline gap-3 border-b border-dashed pb-1.5">
            <dt className="w-8 text-[11px] font-semibold tracking-wider text-muted-foreground">OUT</dt>
            <dd className={cn(slot, !outAt && 'text-muted-foreground/60')}>
              {outAt ? formatTime(outAt) : '-- : --'}
              {state === 'working' && <span aria-hidden className="ml-1 inline-block h-4 w-0.5 translate-y-0.5 bg-primary motion-safe:animate-pulse" />}
            </dd>
            {state === 'done' && (
              <span className="absolute -top-2 right-0 -rotate-6 rounded-md border-2 border-success px-1.5 py-0.5 text-[11px] font-bold tracking-widest text-success uppercase motion-safe:animate-[stamp_320ms_cubic-bezier(.2,1.4,.4,1)_both]">Done</span>
            )}
          </div>
        </dl>
        <div className="flex items-end justify-between gap-2">
          <p aria-label={`Worked ${formatMinutes(worked)}`} className="text-2xl leading-7 font-bold tabular-nums">{formatMinutes(worked)}<span className="ml-1 text-xs font-medium text-muted-foreground">today</span></p>
          {dsr && (
            <Link to="/dsr" aria-label={`DSR ${dsr.logged} of ${dsr.basis}`} title={`DSR: ${dsr.logged} of ${dsr.basis}`} className="text-xs text-muted-foreground hover:underline">
              DSR <b className="text-foreground tabular-nums">{dsr.logged}</b>
            </Link>
          )}
        </div>
      </div>
      <form className="grid w-28 content-center gap-2 border-l border-dashed p-3" onSubmit={(e) => { e.preventDefault(); press() }}>
        {action ? (
          <Button type="submit" loading={punch.isPending} disabled={punch.isPending}
            className={cn('h-auto flex-col gap-1.5 rounded-xl py-4 text-xs font-semibold pointer-coarse:h-auto', inNow && 'bg-foreground text-background hover:bg-foreground/90')}>
            {inNow ? <><LogOutIcon className="size-6" /> Punch out</> : <><LogInIcon className="size-6" /> Punch in</>}
          </Button>
        ) : (
          <p className="grid justify-items-center gap-1 py-4 text-center text-xs font-semibold text-muted-foreground">
            {state === 'done' ? <><CheckIcon className="size-6 text-success" /> See you tomorrow</> : off ? 'Enjoy your day off' : 'Punching is off'}
          </p>
        )}
        {state === 'done' && day && <Button type="button" variant="ghost" size="xs" className="h-auto whitespace-normal py-1 leading-tight" onClick={() => setFixing(true)}><SendIcon /> Checked out by mistake?</Button>}
        {action && <Button type="button" variant="ghost" size="xs" aria-label="Add a note" aria-pressed={noting} onClick={() => setNoting((v) => !v)}><StickyNoteIcon /> Note</Button>}
      </form>
      {noting && action && (
        <Input aria-label="Note (optional)" placeholder="Note (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={255} autoComplete="off" autoFocus className="col-span-2 m-3 mt-0 w-auto bg-card pointer-coarse:h-11"
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); press() } }} />
      )}
      {fixing && day && <AskDialog date={day} reason="I checked out by mistake. My real check-out time is: " onClose={() => setFixing(false)} />}
      {data && leaving && <CheckOutDialog data={data} done={leaving.done} busy={punch.isPending} onConfirm={send} onClose={() => setLeaving(null)} />}
    </section>
  )
}

const dayName = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'short' })
const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true })

/** The clock, moved on each second. */
function useSecond() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return now
}
