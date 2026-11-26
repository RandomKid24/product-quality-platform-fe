import { Link, useLocation } from 'react-router'
import { BOARD_COLUMN_SIZE, labelOf, peopleNames, useBoardColumns, useMeta, type Meta, type Option, type Ticket } from '@/api/tickets'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { TicketIcon } from '@/components/ui/icons'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Priority } from '@/tickets/badges'
import { STATUS_DOTS } from '@/tickets/colors'
import { Filters } from '@/tickets/Filters'
import { FILTER_KEYS, useListFilters } from '@/tickets/useListFilters'
import { ViewHeader } from '@/tickets/ViewHeader'

// ponytail: read only. befui's `kanban` drags cards, but the API cannot change a status yet (API_REQUESTS.md, request 9).
function Card({ ticket, meta, back }: { ticket: Ticket; meta: Meta; back: string }) {
  return (
    <li className="relative grid gap-2 rounded-lg border bg-card p-3 hover:border-muted-foreground/40 has-focus-visible:ring-2 has-focus-visible:ring-ring">
      <p className="flex flex-wrap justify-between gap-x-2 text-xs text-muted-foreground">
        <span className="font-mono">{ticket.key}</span>
        <span className="truncate">{ticket.product?.name ?? 'No product'}</span>
      </p>
      {/* The link covers the card, so a click anywhere on it opens the ticket. */}
      <Link to={`/tickets/${ticket.id}`} state={{ back }} className="text-sm font-medium break-words outline-none after:absolute after:inset-0">{ticket.title}</Link>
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

  /** The list showing just this column, with the same filters. */
  const listFor = (status: string) => {
    const query = new URLSearchParams(params)
    query.delete('page')
    query.set('status', status)
    return `/tickets?${query}`
  }
  const total = (key: 'count' | 'open_count') => columns.reduce((sum, c) => sum + (c.data?.[key] ?? 0), 0)
  const filtered = FILTER_KEYS.some((key) => key !== 'status' && params.get(key))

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
        <div className="-mx-4 flex snap-x scroll-px-4 items-start gap-3 overflow-x-auto px-4 pb-3 nav:-mx-6 nav:scroll-px-6 nav:px-6">
          {statuses.map((status, i) => {
            const column = columns[i]!
            const data = column.data
            return (
              <section key={status.value} aria-label={status.label} className="grid w-[85%] max-w-72 shrink-0 snap-start content-start gap-2 rounded-xl border bg-muted p-2 sm:w-64">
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
                    {data.results.map((ticket) => <Card key={ticket.id} ticket={ticket} meta={meta} back={back} />)}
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
