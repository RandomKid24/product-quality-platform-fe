import { useState } from 'react'
import { useSignOutApp, type ConnectedApp } from '@/api/profile'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { LogOutIcon, MonitorIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/toast'
import { formatDate, formatDateTime } from '@/lib/format'
import { showError } from '@/tickets/notices'

function Row({ app, busy, ask }: { app: ConnectedApp; busy: boolean; ask: () => void }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0 flex-1 basis-48">
        <p className="text-sm font-medium [overflow-wrap:anywhere]">{app.name}</p>
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          <span>Signed in {formatDate(app.signed_in_at)}</span>
          <span>
            {app.last_used_at ? `Last used ${formatDateTime(app.last_used_at)}` : 'Not used yet'}
            {app.last_used_at && app.last_used_ip && ` from ${app.last_used_ip}`}
          </span>
          {app.expires_at && <span>Expires {formatDate(app.expires_at)}</span>}
        </p>
      </div>
      <Button variant="outline" size="sm" className="bg-card pointer-coarse:h-11" loading={busy} disabled={busy} aria-label={`Sign out ${app.name}`} onClick={ask}>
        {!busy && <LogOutIcon />} Sign out
      </Button>
    </li>
  )
}

export function Apps({ apps, signedOut }: { apps: ConnectedApp[]; signedOut: () => void }) {
  // One confirm box for the whole list: it has to outlive the row that signing out removes.
  const [asking, setAsking] = useState<ConnectedApp | null>(null)
  const [open, setOpen] = useState(false)
  const signOut = useSignOutApp()
  const confirm = () => {
    const app = asking!
    // mutateAsync: signing out the last app replaces this list, and the message must not depend on it.
    void signOut.mutateAsync(app.id).then(() => {
      toast.success(`${app.name} was signed out.`)
      signedOut()
    }, showError)
  }
  return (
    <>
      {apps.length === 0 ? (
        <EmptyState icon={<MonitorIcon />} title="No connected apps" description="Apps you sign in to with this account show here." />
      ) : (
        <ul className="divide-y">
          {apps.map((app) => (
            <Row key={app.id} app={app} busy={signOut.isPending && signOut.variables === app.id} ask={() => { setAsking(app); setOpen(true) }} />
          ))}
        </ul>
      )}
      <AlertDialog open={open} onOpenChange={setOpen} destructive title={`Sign out ${asking?.name ?? ''}?`}
        description="It stops working until someone signs it in again." confirmLabel="Sign out app" onConfirm={confirm} />
    </>
  )
}
