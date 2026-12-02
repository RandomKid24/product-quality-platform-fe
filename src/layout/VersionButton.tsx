import { Button } from '@/components/ui/button'
import { DownloadIcon, SparkleIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

/**
 * "What's new" at the foot of the menu. No version number here: the app numbers versions from the whole log
 * (see WhatsNew.tsx), which is only loaded when the dialog opens, and the server's own number would not match.
 */
export function VersionButton({ small, onOpen }: { small: boolean; onOpen: () => void }) {
  return (
    <Button variant="ghost" size={small ? 'icon-sm' : 'sm'} onClick={onOpen} aria-label="What's new"
      className={cn('text-muted-foreground pointer-coarse:min-h-11', !small && 'w-full justify-start')}>
      <SparkleIcon />{!small && <span className="truncate">What's new</span>}
    </Button>
  )
}

/** "Install app" above it, shown only while the browser is offering to install. */
export function InstallButton({ small, onInstall }: { small: boolean; onInstall: () => void }) {
  return (
    <Button variant="ghost" size={small ? 'icon-sm' : 'sm'} onClick={onInstall} aria-label="Install app"
      className={cn('text-muted-foreground pointer-coarse:min-h-11', !small && 'w-full justify-start')}>
      <DownloadIcon />{!small && <span className="truncate">Install app</span>}
    </Button>
  )
}
