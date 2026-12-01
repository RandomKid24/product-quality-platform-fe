import { useMyAttendance } from '@/api/attendance'
import { useHome } from '@/api/home'
import { useMeta } from '@/api/tickets'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { RefreshIcon } from '@/components/ui/icons'
import { glass } from '@/components/ui/floating-shell'
import { SkeletonText } from '@/components/ui/skeleton'
import { Today } from '@/attendance/Today'
import { Hero } from '@/home/Hero'
import { Activity, Approvals, TeamToday, Totals } from '@/home/Company'
import { Leave, MyTickets, Pulse, Week } from '@/home/Mine'
import { Stats } from '@/home/Stats'
import { cn } from '@/lib/utils'
import { TodoCard } from '@/todos/TodoCard'

export function Home() {
  const home = useHome()
  const meta = useMeta().data
  const data = home.data
  const admin = data?.admin
  const mine = useMyAttendance('').data
  return (
    <div className="grid grid-cols-1 gap-4">
      <Hero data={data} />
      {data?.dsr_nudge && <Alert variant="warning">You have nothing on your DSR for today.</Alert>}
      {data && (
        <Stats data={data}>
          <li className="col-span-2 min-w-0 xl:col-span-1"><Today data={mine} home={data} /></li>
        </Stats>
      )}
      {/* One grid, so cards in a row are the same height and no row has a hole. */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {data ? (
          <MyTickets data={data} meta={meta} />
        ) : home.isError ? (
          <ErrorState title="Could not load your day" description={home.error.message}>
            <Button onClick={() => void home.refetch()}><RefreshIcon /> Try again</Button>
          </ErrorState>
        ) : (
          <div role="status" aria-label="Loading your day" className={cn(glass, 'p-4')}><SkeletonText lines={8} /></div>
        )}
        {/* The to-dos work on their own, so they stay even when the rest cannot load. */}
        <TodoCard />
        {data && (
          <>
            <Pulse pulse={data.error_pulse} className="lg:col-span-2 xl:col-span-1" />
            <Week data={data} className="lg:col-span-2" />
            <Leave data={data} className="lg:col-span-2 xl:col-span-1" />
          </>
        )}
        {admin && (
          <>
            <Totals admin={admin} className="lg:col-span-2 xl:col-span-3" />
            <Approvals approvals={admin.approvals} />
            <TeamToday team={admin.team_today} />
            <Activity rows={admin.activity} className="lg:col-span-2 xl:col-span-1" />
          </>
        )}
      </div>
    </div>
  )
}
