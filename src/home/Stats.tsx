import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { HomeData } from '@/api/home'
import { Sparkline } from '@/components/ui/charts'
import { BugIcon, TicketIcon } from '@/components/ui/icons'
import { StatCard } from '@/components/ui/stat-card'

const Go = ({ to, children }: { to: string; children: ReactNode }) => (
  <li className="min-w-0"><Link to={to} className="block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-ring">{children}</Link></li>
)

/** The four figures a person looks at first. Each opens the page behind it. */
export function Stats({ data, children }: { data: HomeData; children?: ReactNode }) {
  const pulse = data.error_pulse
  const change = pulse.delta > 0 ? `${pulse.delta} more than last week` : pulse.delta < 0 ? `${-pulse.delta} fewer than last week` : 'Same as last week'
  return (
    <section aria-label="Your numbers">
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        {children}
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
