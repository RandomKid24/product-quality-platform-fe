import { useHome } from '@/api/home'
import { useMeta } from '@/api/tickets'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { RefreshIcon } from '@/components/ui/icons'
import { glass } from '@/components/ui/floating-shell'
import { SkeletonText } from '@/components/ui/skeleton'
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
  return (
    <div className="grid grid-cols-1 gap-4">
      <Hero greetings={data?.greetings} milestones={data?.milestones} />
      {data?.dsr_nudge && <Alert variant="warning">You have nothing on your DSR for today.</Alert>}
      {data && <Stats data={data} />}
      {/* Two columns on a laptop, and the company beside them when the screen is wide enough. */}
      <div className={cn('grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]', admin && '2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]')}>
        <div className="grid min-w-0 grid-cols-1 gap-4">
          {data ? (
            <>
              <MyTickets data={data} meta={meta} />
              <Week data={data} />
              <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                <Pulse pulse={data.error_pulse} />
                <Leave data={data} />
              </div>
            </>
          ) : home.isError ? (
            <ErrorState title="Could not load your day" description={home.error.message}>
              <Button onClick={() => void home.refetch()}><RefreshIcon /> Try again</Button>
            </ErrorState>
          ) : (
            <div role="status" aria-label="Loading your day" className={cn(glass, 'p-4')}><SkeletonText lines={8} /></div>
          )}
        </div>
        {/* The to-dos work on their own, so they stay even when the rest cannot load. */}
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <TodoCard />
        </div>
        {admin && (
          <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:col-span-2 xl:grid-cols-3 2xl:col-span-1 2xl:grid-cols-1">
            <div className="min-w-0 xl:col-span-3 2xl:col-span-1"><Totals admin={admin} /></div>
            <Approvals approvals={admin.approvals} />
            <TeamToday team={admin.team_today} />
            <Activity rows={admin.activity} />
          </div>
        )}
      </div>
    </div>
  )
}
