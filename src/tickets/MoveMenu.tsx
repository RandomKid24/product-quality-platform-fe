import type { Ref } from 'react'
import type { Option, Ticket } from '@/api/tickets'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ArrowRightIcon } from '@/components/ui/icons'

/** Move a card without dragging: for the keyboard, and for phones. */
export function MoveMenu({ ticket, statuses, onMove, disabled, ref }: {
  ticket: Ticket; statuses: Option[]; onMove: (status: string) => void; disabled?: boolean; ref?: Ref<HTMLButtonElement>
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={ref} variant="ghost" size="icon-sm" aria-label={`Move ${ticket.key}`} disabled={disabled} className="-m-1">
          <ArrowRightIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Move to</DropdownMenuLabel>
        {statuses.filter((s) => s.value !== ticket.status).map((s) => (
          <DropdownMenuItem key={s.value} onSelect={() => onMove(s.value)} className="pointer-coarse:min-h-11">{s.label}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
