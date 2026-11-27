import { useHome } from '@/api/home'
import { useMeta } from '@/api/tickets'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { SkeletonText } from '@/components/ui/skeleton'
import { Hero } from '@/home/Hero'
import { Quote } from '@/home/Quote'
import { Activity, Approvals, TeamToday, Totals } from '@/home/Company'
import { Leave, MyTickets, Pulse, Today, Week } from '@/home/Mine'
import { cn } from '@/lib/utils'
import { TodoCard } from '@/todos/TodoCard'

export function Home() {
  const home = useHome()
  const meta = useMeta().data
  const data = home.data
  const admin = data?.admin
  return (
    <div className="mx-auto grid max-w-6xl gap-3">
      <Hero lines={data?.greetings} />
      {data?.quote && <Quote today={data.quote} />}
      {data?.dsr_nudge && <Alert variant="warning">You have nothing on your DSR for today.</Alert>}
      {data && data.milestones.length > 0 && (
        <ul aria-label="This week’s milestones" className="grid gap-1 text-sm font-medium">
          {data.milestones.map((line, i) => <li key={i} className="[overflow-wrap:anywhere]">{line}</li>)}
        </ul>
      )}
      {admin && <Totals admin={admin} />}
      {/* The to-dos work on their own, so they stay even when the rest cannot load. */}
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-3">
          {data ? (
            <>
              <Today data={data} />
              <MyTickets data={data} meta={meta} />
              <Week week={data.week} />
              <Pulse pulse={data.error_pulse} />
              {admin && <Activity rows={admin.activity} />}
            </>
          ) : home.isError ? (
            <ErrorState title="Could not load your day" description={home.error.message}>
              <Button onClick={() => void home.refetch()}>Try again</Button>
            </ErrorState>
          ) : (
            <div role="status" aria-label="Loading your day" className={cn(glass, 'p-4')}><SkeletonText lines={8} /></div>
          )}
        </div>
        <div className="grid min-w-0 gap-3">
          <TodoCard />
          {admin && <Approvals approvals={admin.approvals} />}
          {admin && <TeamToday team={admin.team_today} />}
          {data && <Leave data={data} />}
        </div>
      </div>
    </div>
  )
}
