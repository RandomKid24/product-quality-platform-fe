import { useCallback, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { BOARD_COLUMN_SIZE, labelOf, useBoardColumns, useMeta, useMoveTicket, useMovingTickets, type Option, type TicketRow as Ticket } from '@/api/tickets'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { TicketIcon } from '@/components/ui/icons'
import { OrderlaneKanban } from '@/components/ui/orderlane-kanban'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { kanbanGroups, type GroupRule } from '@/lib/kanbanGroups'
import { TICKET_FILTER_KEYS, useListFilters } from '@/lib/useListFilters'
import { STATUS_DOTS } from '@/tickets/colors'
import { Filters } from '@/tickets/Filters'
import { showWarning } from '@/tickets/notices'
import { TicketCard } from '@/tickets/TicketCard'
import { ViewHeader } from '@/tickets/ViewHeader'

/** How the statuses are grouped on the board. The statuses themselves, and their order, are the server's. */
const GROUPS: GroupRule[] = [['To do', ['open', 'assigned']], ['In progress', ['in_progress', 'testing']], ['Done', ['resolved', 'closed']]]

export function Board() {
  const { params, change, clear } = useListFilters()
  const metaQuery = useMeta()
  const meta = metaQuery.data
  const statuses: Option[] = meta?.ticket_statuses ?? []
  const columns = useBoardColumns(params, statuses.map((s) => s.value))
  const here = useLocation()
  const navigate = useNavigate()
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
        <OrderlaneKanban<Ticket>
          label="Ticket board"
          unit={['ticket', 'tickets']}
          emptyText="No tickets"
          groups={kanbanGroups(statuses.map((status, i) => {
            const column = columns[i]!
            const data = column.data
            return {
              key: status.value,
              label: status.label,
              dot: STATUS_DOTS[status.value],
              count: data?.count,
              state: column.isError ? (
                <div role="alert" className="grid justify-items-start gap-2 p-1 text-xs text-destructive">
                  {column.error.message}
                  <Button variant="outline" size="sm" onClick={() => void column.refetch()}>Try again</Button>
                </div>
              ) : !data ? (
                <div role="status" aria-label={`Loading ${status.label}`} className="grid gap-2">
                  <Skeleton className="h-24" />
                  <Skeleton className="h-24" />
                </div>
              ) : undefined,
              footer: data && data.count > BOARD_COLUMN_SIZE && (
                <Link to={listFor(status.value)} className="mt-2 block rounded-md p-2 text-center text-xs font-medium text-primary hover:underline">
                  See all {data.count} in the list
                </Link>
              ),
            }
          }), GROUPS)}
          value={Object.fromEntries(statuses.map((status, i) => [status.value, columns[i]?.data?.results ?? []]))}
          onMove={moveTo}
          onCardClick={(ticket) => void navigate(`/tickets/${ticket.id}`, { state: { back } })}
          isBusy={(ticket) => movingIds.includes(ticket.id)}
          renderCard={(ticket) => (
            <TicketCard ticket={ticket} meta={meta} back={back} onMove={(next) => moveTo(ticket, next)}
              moving={movingIds.includes(ticket.id)} refocus={lastMoved === ticket.id} onRefocused={forget} />
          )}
        />
      )}
    </>
  )
}
