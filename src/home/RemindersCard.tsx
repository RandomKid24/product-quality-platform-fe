import { Link } from 'react-router'
import { useReminders } from '@/api/reminders'
import { Button } from '@/components/ui/button'
import { AlarmClockIcon, PlusIcon } from '@/components/ui/icons'
import { Card, MORE } from './parts'
import { clock, when } from '@/reminders/words'

/** Your active reminders, earliest time first. Reminders come from their own endpoint, so Home loading badly does not hide them. */
export function RemindersCard() {
  const query = useReminders()
  const rows = (query.data?.reminders ?? []).filter((r) => r.active)
  return (
    <Card id="reminders" title="Reminders" icon={<AlarmClockIcon />} aside={<Link to="/reminders" className={MORE}>{rows.length > 0 ? 'All reminders' : 'Open'}</Link>}>
      {query.isError ? (
        <p className="text-sm text-muted-foreground">Could not load reminders.</p>
      ) : rows.length === 0 ? (
        <div className="grid justify-items-start gap-3">
          <p className="text-sm text-muted-foreground">{query.isPending ? 'Loading…' : 'Nothing repeating yet.'}</p>
          {!query.isPending && <Button asChild variant="outline" size="sm" className="bg-card"><Link to="/reminders"><PlusIcon /> New reminder</Link></Button>}
        </div>
      ) : (
        <ul className="divide-y rounded-lg border bg-card px-3">
          {rows.slice(0, 4).map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-2.5 text-sm">
              <span className="w-16 shrink-0 font-semibold tabular-nums">{clock(r.time)}</span>
              <span className="grid min-w-0 flex-1">
                <span className="truncate font-medium">{r.title}</span>
                <span className="truncate text-xs text-muted-foreground">{when(r).replace(/ at .*$/, '')}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
