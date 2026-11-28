import { useVersion } from '@/api/system'
import { Button } from '@/components/ui/button'
import { SparkleIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

/** The version at the foot of the menu. It opens "What's new", even when the number could not be loaded. */
export function VersionButton({ small, onOpen }: { small: boolean; onOpen: () => void }) {
  const version = useVersion().data?.version
  const label = version ? `Version ${version}` : "What's new"
  return (
    <Button variant="ghost" size={small ? 'icon-sm' : 'sm'} onClick={onOpen}
      aria-label={version ? `Version ${version}, what's new` : "What's new"} title={small ? label : undefined}
      className={cn('text-muted-foreground pointer-coarse:min-h-11', !small && 'w-full justify-start')}>
      <SparkleIcon />{!small && <span className="truncate">{label}</span>}
    </Button>
  )
}
