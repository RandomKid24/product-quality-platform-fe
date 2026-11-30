import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { labelOf, listQuery, peopleNames, useMeta, useTickets, type Meta, type TicketRow } from '@/api/tickets'
import { glass } from '@/components/ui/floating-shell'
import { ListPager, LoadingRows } from '@/components/list'
import { UnreadDot } from '@/components/MarkRead'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { TicketIcon } from '@/components/ui/icons'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/format'
import { TICKET_FILTER_KEYS, useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { Priority, StatusBadge } from '@/tickets/badges'
import { Filters } from '@/tickets/Filters'
import { SelectionBar } from '@/tickets/Selection'
import { ViewHeader } from '@/tickets/ViewHeader'

function Rows({ tickets, meta, back, selected, onSelect }: {
  tickets: TicketRow[]; meta?: Meta; back: string; selected: number[]; onSelect: (ids: number[]) => void
}) {
  const navigate = useNavigate()
  // On a phone each row becomes a small block: key and status on top, then the title, then the rest.
  const cell = 'max-md:block max-md:p-0'
  return (
    <Table className="max-md:block">
      <TableHeader className="max-md:sr-only">
        <TableRow className="hover:bg-transparent">
          <TableHead><span className="sr-only">Selected</span></TableHead>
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
              if ((event.target as HTMLElement).closest('a, button, label') || window.getSelection()?.toString()) return
              void navigate(`/tickets/${ticket.id}`, { state: { back } })
            }}
          >
            <TableCell className={cn(cell, 'md:pr-0')}>
              <label className="-m-2 grid size-8 place-items-center pointer-coarse:size-11">
                <Checkbox
                  aria-label={`Select ${ticket.key}`}
                  checked={selected.includes(ticket.id)}
                  onCheckedChange={(on) => onSelect(on === true ? [...selected, ticket.id] : selected.filter((id) => id !== ticket.id))}
                />
              </label>
            </TableCell>
            <TableCell className={cn(cell, 'font-mono text-xs whitespace-nowrap text-muted-foreground')}>{ticket.key}</TableCell>
            <TableCell className={cn(cell, 'max-md:order-last max-md:basis-full md:min-w-56')}>
              <p className="flex items-start gap-2">
                {ticket.is_unread && <UnreadDot />}
                <Link to={`/tickets/${ticket.id}`} state={{ back }} className={cn('text-sm break-words [overflow-wrap:anywhere] hover:underline pointer-coarse:inline-block pointer-coarse:py-2', ticket.is_unread ? 'font-semibold' : 'font-medium')}>{ticket.title}</Link>
              </p>
              <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                <span>{ticket.product?.name ?? 'No product'}</span>
                <span>{labelOf(meta?.ticket_types, ticket.type)}</span>
                {ticket.is_overdue && <span className="font-semibold text-destructive">Overdue</span>}
                <span className="lg:hidden">{peopleNames(ticket.assignees) || 'Unassigned'}</span>
              </p>
            </TableCell>
            <TableCell className={cn(cell, 'max-md:ml-auto')}><StatusBadge value={ticket.status} options={meta?.ticket_statuses} /></TableCell>
            <TableCell className={cell}><Priority value={ticket.priority} options={meta?.ticket_priorities} /></TableCell>
            <TableCell className="hidden max-w-48 lg:table-cell">
              {peopleNames(ticket.assignees) ? <span className="line-clamp-2">{peopleNames(ticket.assignees)}</span> : <span className="text-muted-foreground">Unassigned</span>}
            </TableCell>
            <TableCell className="hidden whitespace-nowrap text-muted-foreground min-[1280px]:table-cell">{formatDate(ticket.updated_at)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function Tickets() {
  const { params, change, clear } = useListFilters()
  const query = listQuery(params)
  const tickets = useTickets(query)
  const meta = useMeta().data

  const filtered = TICKET_FILTER_KEYS.some((key) => params.get(key))
  const data = tickets.data
  // Ticks belong to what is on screen: another page or filter starts empty.
  const [ticks, setTicks] = useState({ query, ids: [] as number[] })
  const selected = ticks.query === query ? ticks.ids.filter((id) => data?.results.some((t) => t.id === id)) : []
  const select = (ids: number[]) => setTicks({ query, ids })

  return (
    <>
      <ViewHeader view="list" counts={data} params={params} />
      <Filters params={params} change={change} clear={clear} />

      {tickets.isError ? (
        <ErrorState title="Could not load tickets" description={tickets.error.message}>
          <Button onClick={() => void tickets.refetch()}>Try again</Button>
        </ErrorState>
      ) : !data || (tickets.isPlaceholderData && data.results.length === 0) ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading tickets" /></div>
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={<TicketIcon />}
          title={filtered ? 'No tickets match' : 'No tickets yet'}
          description={filtered ? 'Try a different search or remove a filter.' : 'Tickets you can open will show here.'}
          action={filtered ? <Button variant="outline" onClick={clear}>Clear filters</Button> : undefined}
        />
      ) : (
        <>
          <div aria-busy={tickets.isPlaceholderData} className={cn(glass, 'overflow-hidden transition-opacity', tickets.isPlaceholderData && 'opacity-60')}>
            <SelectionBar
              tickets={data.results}
              // In the order shown on screen.
              selected={data.results.map((t) => t.id).filter((id) => selected.includes(id))}
              onSelect={select}
            />
            <Rows tickets={data.results} meta={meta} back={`/tickets${query}`} selected={selected} onSelect={select} />
          </div>
          <ListPager params={params} change={change} data={data} noun="Tickets" />
        </>
      )}
    </>
  )
}
