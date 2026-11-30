import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { labelOf, peopleNames, type Meta, type TicketRow } from '@/api/tickets'
import { MoveMenu } from '@/components/MoveMenu'
import { UnreadDot } from '@/components/MarkRead'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Priority } from './badges'

/** The inside of a ticket's card on the board. */
export function TicketCard({ ticket, meta, back, onMove, moving, refocus, onRefocused }: {
  ticket: TicketRow; meta: Meta; back: string; onMove: (status: string) => void; moving: boolean; refocus: boolean; onRefocused: () => void
}) {
  const menu = useRef<HTMLButtonElement>(null)
  // A moved card is drawn again in its new column, so put the keyboard back on it.
  useEffect(() => {
    if (!refocus || moving) return
    menu.current?.focus()
    onRefocused() // once only, or it would take the focus again later
  }, [refocus, moving, onRefocused])
  return (
    <>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="font-mono">{ticket.key}</span>
        <span className="ml-auto truncate">{ticket.product?.name ?? 'No product'}</span>
        <MoveMenu ref={menu} name={ticket.key} current={ticket.status} statuses={meta.ticket_statuses} onMove={onMove} disabled={moving} />
      </div>
      <div className="flex items-start gap-2">
        {ticket.is_unread && <UnreadDot />}
        <Link to={`/tickets/${ticket.id}`} state={{ back }} className={cn('text-sm break-words [overflow-wrap:anywhere] hover:underline pointer-coarse:inline-block pointer-coarse:py-2', ticket.is_unread ? 'font-semibold' : 'font-medium')}>{ticket.title}</Link>
      </div>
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
    </>
  )
}
