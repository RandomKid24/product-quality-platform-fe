import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const HEALTH = {
  healthy: { label: 'Healthy', tone: 'border-success/30! text-success' },
  warning: { label: 'Warning', tone: 'border-warning/30! text-warning' },
  critical: { label: 'Critical', tone: 'border-destructive/30! text-destructive' },
}

export function Health({ value }: { value: keyof typeof HEALTH }) {
  return <Badge className={cn('rounded-sm bg-card text-xs', HEALTH[value]?.tone)}>{HEALTH[value]?.label ?? value}</Badge>
}
