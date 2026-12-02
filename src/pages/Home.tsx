import { useMyAttendance } from '@/api/attendance'
import { useHome } from '@/api/home'
import { useSession } from '@/api/session'
import { useMeta } from '@/api/tickets'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { CheckIcon, PlusIcon, RefreshIcon, SlidersIcon, UndoIcon } from '@/components/ui/icons'
import { Today } from '@/attendance/Today'
import { EditFrame } from '@/home/EditFrame'
import { Hero } from '@/home/Hero'
import { Activity, Approvals, TeamToday, Totals } from '@/home/Company'
import { useHomeLayout, type WidgetId } from '@/home/layout'
import { Dsr, Leave, MyTickets, Pulse, Week } from '@/home/Mine'
import { ErrorsFigure, TicketsFigure } from '@/home/Stats'
import { TodoCard } from '@/todos/TodoCard'
import { useRef, useState, type CSSProperties, type ReactNode } from 'react'

/** Names for the arrange bar and the buttons on each widget. */
/** Bento tile sizes: columns wide and rows tall (a row is 7rem). Lists taller than their tile scroll inside it. */
const SIZE: Record<WidgetId, [cols: number, rows: number]> = {
  today: [1, 3], tickets: [1, 2], errors: [1, 4], dsr: [1, 3], 'my-tickets': [1, 6], todos: [1, 6], pulse: [1, 4],
  week: [2, 4], leave: [1, 5], company: [2, 3], approvals: [1, 2], team: [1, 6], activity: [1, 5],
}

const LABEL: Record<WidgetId, string> = {
  today: 'Punch in and out', tickets: 'My open tickets', errors: 'Errors this week', dsr: 'DSR today', 'my-tickets': 'My tickets',
  todos: 'To-dos', pulse: 'Error pulse', week: 'This week', leave: 'Leave', company: 'Company', approvals: 'Approvals', team: 'Team today', activity: 'Recent activity',
}
/** Wide widgets take two columns on a big screen. */

export function Home() {
  const home = useHome()
  const meta = useMeta().data
  const session = useSession().data
  const data = home.data
  const admin = data?.admin
  const mine = useMyAttendance('').data
  const layout = useHomeLayout(session?.user.id ?? 0)
  const [editing, setEditing] = useState(false)
  const dragged = useRef<WidgetId | null>(null)

  // What can be shown right now. The to-dos stand on their own, so they stay even when the rest cannot load.
  const body = (id: WidgetId): ReactNode | null => {
    if (id === 'todos') return <TodoCard />
    if (!data) return null
    switch (id) {
      case 'today': return <Today data={mine} home={data} />
      case 'tickets': return <TicketsFigure data={data} />
      case 'errors': return <ErrorsFigure data={data} />
      case 'dsr': return <Dsr data={data} />
      case 'my-tickets': return <MyTickets data={data} meta={meta} />
      case 'pulse': return <Pulse pulse={data.error_pulse} />
      case 'week': return <Week data={data} />
      case 'leave': return <Leave data={data} />
      case 'company': return admin ? <Totals admin={admin} /> : null
      case 'approvals': return admin ? <Approvals approvals={admin.approvals} /> : null
      case 'team': return admin ? <TeamToday team={admin.team_today} /> : null
      case 'activity': return admin ? <Activity rows={admin.activity} /> : null
    }
  }
  const available = layout.order.filter((id) => id === 'todos' || (data && body(id) !== null))
  const shown = available.filter((id) => !layout.hidden.includes(id))
  const removed = available.filter((id) => layout.hidden.includes(id))

  return (
    <div className="grid grid-cols-1 gap-4">
      <Hero data={data} />
      {data?.dsr_nudge && <Alert variant="warning">You have nothing on your DSR for today.</Alert>}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {editing && !layout.isDefault && <Button variant="ghost" size="sm" onClick={layout.reset}><UndoIcon /> Reset</Button>}
        <Button variant={editing ? 'primary' : 'outline'} size="sm" aria-pressed={editing} onClick={() => setEditing((v) => !v)} className={editing ? undefined : 'bg-card'}>
          {editing ? <><CheckIcon /> Done</> : <><SlidersIcon /> Customize</>}
        </Button>
      </div>
      {editing && (
        <section aria-label="Widgets you removed" className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed p-3 text-sm text-muted-foreground">
          <span>Drag a widget to move it, or use the arrows.</span>
          {removed.map((id) => <Button key={id} variant="outline" size="sm" className="bg-card" onClick={() => layout.show(id)}><PlusIcon /> {LABEL[id]}</Button>)}
        </section>
      )}

      {home.isError && !data ? (
        <ErrorState title="Could not load your day" description={home.error.message}>
          <Button onClick={() => void home.refetch()}><RefreshIcon /> Try again</Button>
        </ErrorState>
      ) : null}
      {shown.length === 0 && !home.isPending ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Nothing is showing. Use Customize to add widgets back.</p>
      ) : (
        <ul className="grid grid-flow-dense grid-cols-1 gap-4 md:auto-rows-[7rem] md:grid-cols-2 xl:grid-cols-3" aria-label="Home widgets">
          {shown.map((id, i) => (
            <li key={id} style={{ '--c': SIZE[id][0], '--r': SIZE[id][1] } as CSSProperties}
              className="min-w-0 md:col-span-(--c) md:row-span-(--r) md:overflow-y-auto md:[&>*]:min-h-full">
              {editing ? (
                <EditFrame label={LABEL[id]} first={i === 0} last={i === shown.length - 1}
                  onMove={(step) => layout.nudge(id, step, shown)} onRemove={() => layout.hide(id)}
                  onDragStart={() => { dragged.current = id }}
                  onDropHere={() => { if (dragged.current && dragged.current !== id) layout.move(dragged.current, layout.order.indexOf(id)) }}>
                  {body(id)}
                </EditFrame>
              ) : body(id)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
