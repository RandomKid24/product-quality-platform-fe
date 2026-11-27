import type { ActivityRow } from '@/api/dashboards'
import { formatDateTime } from '@/lib/format'

/** What happened, newest first. Titles are plain text. */
export function ActivityList({ rows, label, empty }: { rows: ActivityRow[]; label: string; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>
  return (
    <ol aria-label={label} className="divide-y">
      {rows.map((row) => (
        <li key={row.id} className="grid gap-0.5 py-2 [overflow-wrap:anywhere]">
          <p className="text-sm font-medium">{row.title}</p>
          {row.description && <p className="line-clamp-3 text-sm whitespace-pre-wrap text-muted-foreground">{row.description}</p>}
          <p className="text-xs text-muted-foreground">{row.actor?.name ?? 'System'}, {formatDateTime(row.created_at)}</p>
        </li>
      ))}
    </ol>
  )
}

export const words = (code: string) => { const text = code.replaceAll('_', ' '); return text.charAt(0).toUpperCase() + text.slice(1) }
export const shortDay = (iso: string, format: (iso: string) => string) => format(iso).slice(0, -5) // without the year
