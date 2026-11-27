import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { BOARD_COLUMN_SIZE, labelOf, peopleNames, useBoardColumns, useMeta, useMoveTicket, useMovingTickets, type Meta, type Option, type TicketRow as Ticket } from '@/api/tickets'
import { MoveMenu } from '@/components/MoveMenu'
import { glass } from '@/components/ui/floating-shell'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { TicketIcon } from '@/components/ui/icons'
import { useDragLift } from '@/components/ui/motion-hooks'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Priority } from '@/tickets/badges'
import { STATUS_DOTS } from '@/tickets/colors'
import { Filters } from '@/tickets/Filters'
import { showWarning } from '@/tickets/notices'
import { TICKET_FILTER_KEYS, useListFilters } from '@/lib/useListFilters'
import { ViewHeader } from '@/tickets/ViewHeader'

type Drag = ReturnType<typeof useDragLift<string>>

function Card({ ticket, meta, back, drag, onMove, moving, refocus, onRefocused }: {
  ticket: Ticket; meta: Meta; back: string; drag: Drag; onMove: (status: string) => void; moving: boolean; refocus: boolean; onRefocused: () => void
}) {
  const navigate = useNavigate()
  const menu = useRef<HTMLButtonElement>(null)
  // A moved card is drawn again in its new column, so put the keyboard back on it.
  useEffect(() => {
    if (!refocus || moving) return
    menu.current?.focus()
    onRefocused() // once only, or it would take the focus again later
  }, [refocus, moving, onRefocused])
  return (
    <li
      onPointerDown={moving ? undefined : drag.start(String(ticket.id))}
      onDragStart={(event) => event.preventDefault()}
      onClick={(event) => {
        // The title is the real link; this lets the rest of the card open the ticket too.
        // The menu is drawn outside the card, but its clicks still bubble here.
        const target = event.target as HTMLElement
        if (!event.currentTarget.contains(target) || target.closest('a, button')) return
        void navigate(`/tickets/${ticket.id}`, { state: { back } })
      }}
      className={cn(
        'grid cursor-grab gap-2 rounded-xl border bg-card p-3 select-none [-webkit-touch-callout:none] hover:border-muted-foreground/40',
        (moving || drag.drag?.id === String(ticket.id)) && 'opacity-50',
      )}
    >
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="font-mono">{ticket.key}</span>
        <span className="ml-auto truncate">{ticket.product?.name ?? 'No product'}</span>
        <MoveMenu ref={menu} name={ticket.key} current={ticket.status} statuses={meta.ticket_statuses} onMove={onMove} disabled={moving} />
      </div>
      <Link to={`/tickets/${ticket.id}`} state={{ back }} className="justify-self-start text-sm font-medium break-words hover:underline">{ticket.title}</Link>
      <p className="flex flex-wrap items-center gap-x-3 text-xs">
        <Priority value={ticket.priority} options={meta.ticket_priorities} />
        <span className="text-muted-foreground">{labelOf(meta.ticket_types, ticket.type)}</span>
      </p>
      <p className="text-xs text-muted-foreground">{peopleNames(ticket.assignees) || 'Unassigned'}</p>
      {ticket.deadline && (
        <p className={cn('text-xs', ticket.is_overdue ? 'font-semibold text-destructive' : 'text-muted-foreground')}>
          {ticket.is_overdue ? 'Overdue, due' : 'Due'} {formatDate(ticket.deadline)}
        </p>
      )}
    </li>
  )
}

export function Board() {
  const { params, change, clear } = useListFilters()
  const metaQuery = useMeta()
  const meta = metaQuery.data
  const statuses: Option[] = meta?.ticket_statuses ?? []
  const columns = useBoardColumns(params, statuses.map((s) => s.value))
  const here = useLocation()
  const back = here.pathname + here.search
  const all = columns.length > 0 && columns.every((c) => c.data && !c.isPlaceholderData)

  const movingIds = useMovingTickets()
  const [lastMoved, setLastMoved] = useState<number>()
  const forget = useCallback(() => setLastMoved(undefined), [])
  const move = useMoveTicket({
    saved: (saved) => {
      toast.success(`${saved.key} moved to ${labelOf(statuses, saved.status)}.`)
      showWarning(saved)
    },
    failed: (error, { ticket }) => toast.error(`${ticket.key} was not moved.`, error.message, { duration: 8000 }),
  })
  const moveTo = (ticket: Ticket, status: string) => {
    if (status === ticket.status) return
    setLastMoved(ticket.id)
    move.mutate({ ticket, status })
  }

  const board = useRef<HTMLDivElement>(null)
  const drag = useDragLift<string>({
    locate: (x, y) => {
      const edge = board.current!.getBoundingClientRect()
      // Near the left or right edge, scroll to the columns that are out of sight.
      if (x > edge.right - 48) board.current!.scrollLeft += 14
      else if (x < edge.left + 48) board.current!.scrollLeft -= 14
      return document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-column]')?.dataset.column ?? null
    },
    // The server keeps no order inside a column, so only a change of column does anything.
    drop: (id, status) => {
      const ticket = columns.flatMap((c) => c.data?.results ?? []).find((t) => String(t.id) === id)
      if (ticket) moveTo(ticket, status)
    },
  })

  /** The list showing just this column, with the same filters. */
  const listFor = (status: string) => {
    const query = new URLSearchParams(params)
    query.delete('page')
    query.set('status', status)
    return `/tickets?${query}`
  }
  const total = (key: 'count' | 'open_count') => columns.reduce((sum, c) => sum + (c.data?.[key] ?? 0), 0)
  const filtered = TICKET_FILTER_KEYS.some((key) => key !== 'status' && params.get(key))

  return (
    <>
      <ViewHeader view="board" params={params} counts={all ? { count: total('count'), open_count: total('open_count') } : undefined} />
      <Filters board params={params} change={change} clear={clear} />
      {!meta ? (
        // The columns are the server's statuses, so nothing can be drawn before they arrive.
        metaQuery.isError ? (
          <ErrorState title="Could not load the board" description={metaQuery.error.message}>
            <Button onClick={() => void metaQuery.refetch()}>Try again</Button>
          </ErrorState>
        ) : (
          <div role="status" aria-label="Loading board" className="flex gap-3 overflow-hidden">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-64 w-64 shrink-0" />)}
          </div>
        )
      ) : all && total('count') === 0 ? (
        <EmptyState
          icon={<TicketIcon />}
          title={filtered ? 'No tickets match' : 'No tickets yet'}
          description={filtered ? 'Try a different search or remove a filter.' : 'Tickets you can open will show here.'}
        />
      ) : (
        <div
          ref={board}
          // Snapping would fight the scrolling while a card is dragged.
          className={cn('-mx-2 flex scroll-px-2 items-start gap-3 overflow-x-auto px-2 pb-6 nav:-mx-3 nav:scroll-px-3 nav:px-3 min-[1280px]:-mx-6 min-[1280px]:scroll-px-6 min-[1280px]:px-6', !drag.drag && 'snap-x')}
        >
          {statuses.map((status, i) => {
            const column = columns[i]!
            const data = column.data
            return (
              <section
                key={status.value}
                aria-label={status.label}
                data-column={status.value}
                className={cn(
                  glass,
                  'grid w-[85%] max-w-72 shrink-0 snap-start content-start gap-2 p-2 sm:w-64',
                  drag.drag?.slot === status.value && 'border-primary ring-2 ring-primary/30',
                )}
              >
                <h2 className="flex items-center gap-2 px-1 py-1 text-sm font-semibold">
                  <span aria-hidden className={cn('size-2 rounded-full', STATUS_DOTS[status.value] ?? 'bg-muted-foreground')} />
                  {status.label}
                  {data && <span className="ml-auto font-normal text-muted-foreground tabular-nums">{data.count}</span>}
                </h2>
                {column.isError ? (
                  <div role="alert" className="grid justify-items-start gap-2 p-1 text-xs text-destructive">
                    {column.error.message}
                    <Button variant="outline" size="sm" onClick={() => void column.refetch()}>Try again</Button>
                  </div>
                ) : !data ? (
                  <div role="status" aria-label={`Loading ${status.label}`} className="grid gap-2">
                    <Skeleton className="h-24" />
                    <Skeleton className="h-24" />
                  </div>
                ) : data.results.length === 0 ? (
                  <p className="rounded-lg border border-dashed py-4 text-center text-xs text-muted-foreground">No tickets</p>
                ) : (
                  <ul className={cn('grid gap-2 transition-opacity', column.isPlaceholderData && 'opacity-60')}>
                    {data.results.map((ticket) => <Card
                        key={ticket.id}
                        ticket={ticket}
                        meta={meta}
                        back={back}
                        drag={drag}
                        onMove={(next) => moveTo(ticket, next)}
                        moving={movingIds.includes(ticket.id)}
                        refocus={lastMoved === ticket.id}
                        onRefocused={forget}
                      />)}
                  </ul>
                )}
                {data && data.count > BOARD_COLUMN_SIZE && (
                  <Link to={listFor(status.value)} className="rounded-md p-2 text-center text-xs font-medium text-primary hover:underline">
                    See all {data.count} in the list
                  </Link>
                )}
              </section>
            )
          })}
        </div>
      )}
    </>
  )
}
