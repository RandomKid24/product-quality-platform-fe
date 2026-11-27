import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Entry } from '@/api/dsr'
import { labelOf, useMeta } from '@/api/tickets'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const LINK = 'hover:underline pointer-coarse:inline-block pointer-coarse:py-2'

/** DSR rows. Task names and notes are typed by people: shown as plain text. */
export function EntryList({ entries, showPerson, actions, className }: {
  entries: Entry[]; showPerson?: boolean; actions?: (entry: Entry) => ReactNode; className?: string
}) {
  const meta = useMeta().data
  return (
    <ul className={cn('divide-y', className)}>
      {entries.map((e) => (
        <li key={e.id} aria-label={e.task_name} className="flex flex-wrap items-start gap-x-3 gap-y-2 p-4">
          <div className="grid min-w-0 flex-1 basis-56 gap-1">
            <p className="text-sm font-semibold [overflow-wrap:anywhere]">{e.task_name}</p>
            <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground [overflow-wrap:anywhere]">
              {showPerson && <span>{e.user.name}</span>}
              {e.ticket && <Link to={`/tickets/${e.ticket.id}`} className={LINK}>{e.ticket.key}</Link>}
              {e.product && <span>{e.product.name}</span>}
              <span>{labelOf(meta?.dsr_categories, e.category)}</span>
              <span>{labelOf(meta?.dsr_statuses, e.status)}</span>
              {e.is_auto_logged && <span>Added from a ticket</span>}
            </p>
            {e.notes && <p className="text-sm whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">{e.notes}</p>}
            {(e.needs_time || e.unverified) && (
              <p className="flex flex-wrap items-center gap-2 text-xs">
                {e.needs_time && <><Badge variant="danger">Needs time</Badge><span className="text-muted-foreground">Enter the time you actually worked.{e.elapsed && ` The ticket was open ${e.elapsed}.`}</span></>}
                {e.unverified && <><Badge variant="outline">Unverified</Badge><span className="text-muted-foreground">Typed in through the DSR tool with nothing to back it.</span></>}
              </p>
            )}
          </div>
          <p className="text-sm font-semibold tabular-nums">{e.hours_spent} h</p>
          {actions?.(e)}
        </li>
      ))}
    </ul>
  )
}
