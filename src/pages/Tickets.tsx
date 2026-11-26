import { useCallback } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { listQuery, useMeta, useTickets, type Meta, type Ticket } from '@/api/tickets'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { TicketIcon } from '@/components/ui/icons'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { labelOf, Priority, StatusBadge } from '@/tickets/badges'
import { Filters, type Change } from '@/tickets/Filters'

const people = (ticket: Ticket) => ticket.assignees.map((a) => a.name).join(', ')

function Rows({ tickets, meta, back }: { tickets: Ticket[]; meta?: Meta; back: string }) {
  const navigate = useNavigate()
  // On a phone each row becomes a small block: key and status on top, then the title, then the rest.
  const cell = 'max-md:block max-md:p-0'
  return (
    <Table className="max-md:block">
      <TableHeader className="max-md:sr-only">
        <TableRow className="hover:bg-transparent">
          <TableHead>Key</TableHead>
          <TableHead className="w-full">Ticket</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Priority</TableHead>
          <TableHead className="hidden lg:table-cell">Assignees</TableHead>
          <TableHead className="hidden min-[1280px]:table-cell">Updated</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="max-md:block">
        {tickets.map((ticket) => (
          <TableRow
            key={ticket.id}
            className="cursor-pointer max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-3 max-md:gap-y-2 max-md:p-4"
            onClick={(event) => {
              // The title is the real link; this lets the rest of the row open it too.
              if ((event.target as HTMLElement).closest('a') || window.getSelection()?.toString()) return
              void navigate(`/tickets/${ticket.id}`, { state: { list: back } })
            }}
          >
            <TableCell className={cn(cell, 'font-mono text-xs whitespace-nowrap text-muted-foreground')}>{ticket.key}</TableCell>
            <TableCell className={cn(cell, 'max-md:order-last max-md:basis-full md:min-w-56')}>
              <Link to={`/tickets/${ticket.id}`} state={{ list: back }} className="text-sm font-medium break-words hover:underline">{ticket.title}</Link>
              <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                <span>{ticket.product?.name ?? 'No product'}</span>
                <span>{labelOf(meta?.ticket_types, ticket.type)}</span>
                {ticket.is_overdue && <span className="font-semibold text-destructive">Overdue</span>}
                <span className="lg:hidden">{people(ticket) || 'Unassigned'}</span>
              </p>
            </TableCell>
            <TableCell className={cn(cell, 'max-md:ml-auto')}><StatusBadge value={ticket.status} options={meta?.ticket_statuses} /></TableCell>
            <TableCell className={cell}><Priority value={ticket.priority} options={meta?.ticket_priorities} /></TableCell>
            <TableCell className="hidden max-w-48 lg:table-cell">
              {people(ticket) ? <span className="line-clamp-2">{people(ticket)}</span> : <span className="text-muted-foreground">Unassigned</span>}
            </TableCell>
            <TableCell className="hidden whitespace-nowrap text-muted-foreground min-[1280px]:table-cell">{formatDate(ticket.updated_at)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function LoadingRows() {
  return (
    <div role="status" aria-label="Loading tickets" className="divide-y">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} aria-hidden className="grid gap-2 p-4">
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-3 w-2/5" />
        </div>
      ))}
    </div>
  )
}

export function Tickets() {
  const [params, setParams] = useSearchParams()
  const query = listQuery(params)
  const tickets = useTickets(query)
  const meta = useMeta().data

  /** Any change to the filters goes back to page 1. */
  const change: Change = useCallback(
    (changes, options) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.delete('page')
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value)
            else next.delete(key)
          }
          return next
        },
        { replace: options?.replace },
      )
    },
    [setParams],
  )
  const clear = () => change({ q: '', status: '', priority: '', type: '', product: '', assigned: '', overdue: '' })
  const filtered = ['q', 'status', 'priority', 'type', 'product', 'assigned', 'overdue'].some((key) => params.get(key))
  const data = tickets.data

  return (
    <>
      <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Tickets</h1>
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {data && `${data.count} ${data.count === 1 ? 'ticket' : 'tickets'}, ${data.open_count} open`}
        </p>
      </div>
      <Filters params={params} change={change} clear={clear} />

      {tickets.isError ? (
        <ErrorState title="Could not load tickets" description={tickets.error.message}>
          <Button onClick={() => void tickets.refetch()}>Try again</Button>
        </ErrorState>
      ) : !data || (tickets.isPlaceholderData && data.results.length === 0) ? (
        <div className="overflow-hidden rounded-lg border bg-card"><LoadingRows /></div>
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={<TicketIcon />}
          title={filtered ? 'No tickets match' : 'No tickets yet'}
          description={filtered ? 'Try a different search or remove a filter.' : 'Tickets you can open will show here.'}
          action={filtered ? <Button variant="outline" onClick={clear}>Clear filters</Button> : undefined}
        />
      ) : (
        <>
          <div aria-busy={tickets.isPlaceholderData} className={cn('overflow-hidden rounded-lg border bg-card transition-opacity', tickets.isPlaceholderData && 'opacity-60')}>
            <Rows tickets={data.results} meta={meta} back={query} />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <Select value={params.get('per_page') ?? '20'} onValueChange={(size) => change({ per_page: size === '20' ? '' : size })}>
              <SelectTrigger aria-label="Tickets per page" className="w-36 bg-card"><SelectValue /></SelectTrigger>
              <SelectContent>
                {['10', '20', '50', '100'].map((size) => <SelectItem key={size} value={size}>{size} per page</SelectItem>)}
              </SelectContent>
            </Select>
            {data.pages > 1 && (
              <Pagination
                page={data.page}
                pageCount={data.pages}
                onPageChange={(page) => change({ page: page > 1 ? String(page) : '' })}
                className="pointer-coarse:[&_button]:h-11 pointer-coarse:[&_button]:min-w-11"
              />
            )}
          </div>
        </>
      )}
    </>
  )
}
