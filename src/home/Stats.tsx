import { Link } from 'react-router'
import type { HomeData } from '@/api/home'
import { Sparkline } from '@/components/ui/charts'
import { BugIcon, TicketIcon } from '@/components/ui/icons'
import { StatCard } from '@/components/ui/stat-card'

const go = 'block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-ring'

export function TicketsFigure({ data }: { data: HomeData }) {
  return (
    <Link to="/tickets?assigned=me" className={go}>
      <StatCard label="My open tickets" icon={<TicketIcon />} value={data.my_ticket_count}
        hint={data.due_soon.some((t) => t.is_overdue) ? <span className="font-semibold text-destructive">Something is overdue</span> : data.due_soon.length ? 'Some are due soon' : 'Nothing due this week'} />
    </Link>
  )
}

export function ErrorsFigure({ data }: { data: HomeData }) {
  const pulse = data.error_pulse
  const change = pulse.delta > 0 ? `${pulse.delta} more than last week` : pulse.delta < 0 ? `${-pulse.delta} fewer than last week` : 'Same as last week'
  return (
    <Link to="/errors" className={go}>
      <StatCard label="Errors this week" icon={<BugIcon />} value={pulse.week} hint={change}
        chart={pulse.daily.some(Boolean) && <Sparkline data={pulse.daily} className="text-destructive" />} />
    </Link>
  )
}
