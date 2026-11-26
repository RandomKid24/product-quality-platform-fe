import { labelOf, type Option } from '@/api/tickets'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

// Same meanings as the current web app: blue to do, orange in progress, purple testing, green done, grey closed.
const STATUS_TONES: Record<string, string> = {
  open: 'bg-info/4 text-info',
  assigned: 'bg-info/4 text-info',
  in_progress: 'bg-warning/6 text-warning',
  testing: 'bg-purple/10 text-purple',
  resolved: 'bg-success/8 text-success',
  investigating: 'bg-warning/6 text-warning', // an error status
  // lead stages, solid like "active"
  generated: 'border-info/30! bg-card text-info',
  req_gathering: 'border-info/30! bg-card text-info',
  estimation: 'border-warning/30! bg-card text-warning',
  quote_sent: 'border-purple/30! bg-card text-purple',
  won: 'border-success/30! bg-card text-success',
  active: 'border-success/30! bg-card text-success', // survey status, solid so it reads on glass; draft and closed stay grey
}

const PRIORITY_BARS: Record<string, string> = { critical: 'bg-destructive', high: 'bg-destructive', medium: 'bg-warning' }

export function StatusBadge({ value, options }: { value: string; options?: Option[] }) {
  return <Badge className={cn('rounded-sm border-transparent text-xs', STATUS_TONES[value])}>{labelOf(options, value)}</Badge>
}

export function Priority({ value, options }: { value: string; options?: Option[] }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span aria-hidden className={cn('h-3 w-1 rounded-full', PRIORITY_BARS[value] ?? 'bg-muted-foreground')} />
      <span className={cn(value === 'critical' && 'font-semibold')}>{labelOf(options, value)}</span>
    </span>
  )
}
