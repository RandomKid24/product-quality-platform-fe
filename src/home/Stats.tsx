import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { HomeData } from '@/api/home'
import { Sparkline } from '@/components/ui/charts'
import { BugIcon, ClipboardListIcon, ClockIcon, TicketIcon } from '@/components/ui/icons'
import { ProgressRing } from '@/components/ui/progress-ring'
import { StatCard } from '@/components/ui/stat-card'
import { formatMinutes, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

const Go = ({ to, children }: { to: string; children: ReactNode }) => (
  <li className="min-w-0"><Link to={to} className="block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-ring">{children}</Link></li>
)

/** The four figures a person looks at first. Each opens the page behind it. */
export function Stats({ data }: { data: HomeData }) {
  const a = data.attendance
  const dsr = data.dsr_today
  const pulse = data.error_pulse
  const line = a.on_leave_today ? 'On approved leave'
    : a.check_in && !a.check_out ? `Working since ${formatTime(a.check_in)}`
    : a.check_in && a.check_out ? `Worked from ${formatTime(a.check_in)} to ${formatTime(a.check_out)}`
    : a.is_weekly_off ? 'Weekly off' : 'Not punched in'
  const change = pulse.delta > 0 ? `${pulse.delta} more than last week` : pulse.delta < 0 ? `${-pulse.delta} fewer than last week` : 'Same as last week'
  return (
    <section aria-label="Your numbers">
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Go to="/attendance"><StatCard label="Worked today" icon={<ClockIcon />} value={formatMinutes(a.today_minutes)} hint={line} /></Go>
        <Go to="/dsr">
          <StatCard label="DSR today" icon={<ClipboardListIcon />} value={dsr.logged} hint={`of ${dsr.basis}`}
            chart={<ProgressRing value={dsr.percent} size={40} stroke={4} aria-label="Part of the day in your DSR" className={cn('ml-auto', dsr.state === 'low' && 'text-warning')}><span className="text-[11px]">{dsr.percent}%</span></ProgressRing>} />
        </Go>
        <Go to="/tickets?assigned=me">
          <StatCard label="My open tickets" icon={<TicketIcon />} value={data.my_ticket_count}
            hint={data.due_soon.some((t) => t.is_overdue) ? <span className="font-semibold text-destructive">Something is overdue</span> : data.due_soon.length ? 'Some are due soon' : 'Nothing due this week'} />
        </Go>
        <Go to="/errors">
          <StatCard label="Errors this week" icon={<BugIcon />} value={pulse.week} hint={change}
            chart={pulse.daily.some(Boolean) && <Sparkline data={pulse.daily} className="text-destructive" />} />
        </Go>
      </ul>
    </section>
  )
}
