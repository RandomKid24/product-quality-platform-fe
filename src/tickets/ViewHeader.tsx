import { PageHeader } from '@/components/PageHeader'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { PlusIcon, TicketIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

/** The Tickets heading, its counts and the List / Board switch. */
export function ViewHeader({ view, counts, params }: { view: 'list' | 'board'; counts?: { count: number; open_count: number }; params: URLSearchParams }) {
  // Filters carry over to the other view; the page number does not.
  const kept = new URLSearchParams(params)
  kept.delete('page')
  const query = kept.size ? `?${kept}` : ''
  const views = [
    { id: 'list', label: 'List', to: `/tickets${query}` },
    { id: 'board', label: 'Board', to: `/tickets/board${query}` },
  ]
  return (
    <PageHeader icon={<TicketIcon />} title="Tickets" note={counts && `${counts.count} ${counts.count === 1 ? 'ticket' : 'tickets'}, ${counts.open_count} open`}>
      <nav aria-label="View" className="flex rounded-md border bg-card p-1">
        {views.map((v) => (
          <Link
            key={v.id}
            to={v.to}
            aria-current={v.id === view ? 'page' : undefined}
            className={cn(
              'grid min-h-7 place-items-center rounded-sm px-3 text-sm font-medium pointer-coarse:min-h-11',
              v.id === view ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {v.label}
          </Link>
        ))}
      </nav>
      <Button asChild size="sm" className="pointer-coarse:h-11">
        <Link to="/tickets/new"><PlusIcon /> New ticket</Link>
      </Button>
    </PageHeader>
  )
}
