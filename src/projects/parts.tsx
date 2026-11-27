import type { Crunch, ProjectCard } from '@/api/projects'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

export const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`
const CRUNCH: Record<string, string> = { done: 'Done', late: 'Late', soon: 'Due soon', open: 'Open' }

export function ProjectFlags({ project: p }: { project: ProjectCard }) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <span>{days(p.days)} in this phase</span>
      {p.late_days > 0 && <Badge variant="outline" className="border-destructive/40! text-destructive">{days(p.late_days)} late</Badge>}
    </p>
  )
}

export const CrunchState = ({ item }: { item: Crunch }) => (
  <span className={cn(item.state === 'late' && 'font-semibold text-destructive', item.state === 'done' && 'text-success')}>{CRUNCH[item.state] ?? item.state}</span>
)

export function CrunchLine({ item, more }: { item: Crunch; more: number }) {
  return (
    <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
      Next Crunch: {item.feature}, due {formatDate(item.due)}. <CrunchState item={item} />{more > 0 && `. ${more} more open`}
    </p>
  )
}
