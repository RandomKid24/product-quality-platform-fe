import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { isStatus } from '@/api/client'
import { useAppUser, useUserAction, type AppUser, type AppUserDetail as Detail, type UserAction } from '@/api/platform'
import { Modal } from '@/components/Modal'
import { Alert } from '@/components/ui/alert'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { DescriptionList } from '@/components/ui/description-list'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { BanIcon, ChevronLeftIcon, IdCardIcon, LogOutIcon, RotateCcwIcon, PhoneIcon, TrashIcon, XIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { StatusBadge } from '@/platform/parts'
import { PROVIDER } from '@/platform/words'
import { showError } from '@/tickets/notices'

const BUTTONS: Record<UserAction, { label: string; icon: React.ReactNode; danger?: boolean }> = {
  logout: { label: 'Force sign out', icon: <LogOutIcon /> },
  restore: { label: 'Restore access', icon: <RotateCcwIcon /> },
  revoke: { label: 'Revoke access', icon: <BanIcon /> },
  delete: { label: 'Delete user', icon: <TrashIcon />, danger: true },
  purge: { label: 'Delete permanently', icon: <XIcon />, danger: true },
}
/** A deleted account stays deleted: the server refuses to revoke, restore or delete it again. */
const OFFERED: Record<AppUser['status'], UserAction[]> = {
  active: ['logout', 'revoke', 'delete', 'purge'],
  revoked: ['logout', 'restore', 'delete', 'purge'],
  deleted: ['logout', 'purge'],
}
const CONFIRM: Record<UserAction, { title: (who: string) => string; text: string; button: string; done: string }> = {
  logout: { title: (who) => `Sign ${who} out everywhere?`, text: 'Every phone they are signed in on is signed out.', button: 'Sign out everywhere', done: 'Signed out everywhere.' },
  restore: { title: (who) => `Restore access for ${who}?`, text: 'They can sign in again.', button: 'Restore access', done: 'Access restored.' },
  revoke: { title: (who) => `Revoke ${who}?`, text: 'They are signed out at once and cannot sign in until restored.', button: 'Revoke', done: 'Access revoked.' },
  delete: { title: (who) => `Delete ${who}?`, text: 'The account is closed and hidden from the list, and their backed-up cards are set to be erased. This cannot be undone.', button: 'Delete user', done: 'User deleted.' },
  purge: { title: (who) => `Permanently delete ${who}?`, text: 'The account and its sessions are erased for good, and the email can sign up again. This cannot be undone.', button: 'Delete permanently', done: 'User permanently deleted.' },
}

function RevokeDialog({ who, onClose, onRevoke }: { who: string; onClose: () => void; onRevoke: (reason: string) => void }) {
  const [reason, setReason] = useState('')
  return (
    <Modal title={CONFIRM.revoke.title(who)} description={CONFIRM.revoke.text} onClose={onClose}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); onRevoke(reason.trim()) }}>
        <Field label="Reason (optional)"><Input value={reason} maxLength={255} autoComplete="off" onChange={(e) => setReason(e.target.value)} /></Field>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" className="pointer-coarse:h-11" onClick={onClose}><XIcon /> Cancel</Button>
          <Button type="submit" variant="destructive" className="pointer-coarse:h-11"><BanIcon /> Revoke</Button>
        </div>
      </form>
    </Modal>
  )
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <section aria-label={title} className={cn(glass, 'grid content-start gap-3 p-4')}><h2 className="text-base font-semibold">{title}</h2>{children}</section>
}

function Person({ data }: { data: Detail }) {
  const { user, sessions, events, card_count } = data
  const act = useUserAction(user.id)
  const navigate = useNavigate()
  const [asking, setAsking] = useState<UserAction | null>(null)
  const who = user.name || user.email
  const when = (iso: string | null) => (iso ? formatDateTime(iso) : '')

  const run = async (action: UserAction, reason?: string) => {
    setAsking(null)
    try {
      await act.mutateAsync({ action, reason })
      toast.success(CONFIRM[action].done)
      if (action === 'purge') await navigate('/app-users', { replace: true })
    } catch (error) {
      showError(error as Error) // a 409 says why; the page reloads either way
    }
  }

  return (
    <>
      <div className="mb-4 grid gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{who}</h1>
          <StatusBadge status={user.status} />
        </div>
        {user.name && <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{user.email}</p>}
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {OFFERED[user.status]?.map((action) => (
          <Button key={action} variant={BUTTONS[action].danger ? 'destructive' : 'outline'} className={cn('pointer-coarse:h-11', !BUTTONS[action].danger && 'bg-card')} disabled={act.isPending} onClick={() => setAsking(action)}>
            {BUTTONS[action].icon} {BUTTONS[action].label}
          </Button>
        ))}
      </div>
      {user.status === 'revoked' && (
        <Alert variant="danger" className="mb-4">
          Revoked {when(user.revoked_at)}. They cannot sign in.{user.revoked_reason && <span className="block [overflow-wrap:anywhere]">Reason: {user.revoked_reason}</span>}
        </Alert>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <Panel title="Profile">
          <DescriptionList items={[
            { label: 'Sign-in method', value: PROVIDER[user.auth_provider] ?? user.auth_provider },
            { label: 'Email', value: user.email_verified ? 'Verified' : 'Not verified' },
            { label: 'Signed up', value: when(user.created_at) },
            { label: 'Last sign-in', value: when(user.last_login_at) || 'Never' },
            ...(user.deleted_at ? [{ label: 'Deleted', value: when(user.deleted_at) }] : []),
          ]} />
        </Panel>
        <Panel title="Cloud backup">
          <DescriptionList items={[
            {
              label: 'Backup', value: user.cloud_backup_enabled ? `On${user.cloud_consent_at ? ` since ${when(user.cloud_consent_at)}` : ''}`
                : user.cloud_consent_off_at ? `Off since ${when(user.cloud_consent_off_at)}` : 'Never turned on',
            },
            { label: 'Consent text version', value: user.cloud_consent_version ?? 'None' },
            { label: 'Backed-up cards', value: card_count },
          ]} />
          {card_count > 0 && (
            <div><Button asChild variant="outline" className="bg-card pointer-coarse:h-11"><Link to={`/app-users/cards?view=cards&user=${user.id}`}><IdCardIcon /> View their cards</Link></Button></div>
          )}
        </Panel>
        <Panel title={`Signed-in devices (${sessions.length})`}>
          {sessions.length === 0 ? <EmptyState icon={<PhoneIcon />} title="Not signed in anywhere" /> : (
            <ul className="divide-y">
              {sessions.map((s, i) => (
                <li key={i} className="grid gap-0.5 py-2 text-sm">
                  <span className="[overflow-wrap:anywhere]">{s.device_info || 'Unknown device'}</span>
                  <span className="text-xs text-muted-foreground">Since {formatDateTime(s.created_at)} · ends {formatDateTime(s.expires_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Recent activity">
          {events.length === 0 ? <EmptyState icon={<PhoneIcon />} title="Nothing yet" /> : (
            <ul className="divide-y">
              {events.map((e, i) => (
                <li key={i} className="grid gap-0.5 py-2 text-sm">
                  <span className="font-medium first-letter:uppercase">{e.event.replaceAll('_', ' ')}</span>
                  <span className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{formatDateTime(e.created_at)}{e.ip && ` · ${e.ip}`}</span>
                  {e.user_agent && <span className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{e.user_agent}</span>}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      {asking === 'revoke' && <RevokeDialog who={who} onClose={() => setAsking(null)} onRevoke={(reason) => void run('revoke', reason)} />}
      <AlertDialog
        open={!!asking && asking !== 'revoke'}
        onOpenChange={(open) => !open && setAsking(null)}
        title={asking ? CONFIRM[asking].title(who) : ''}
        description={asking ? CONFIRM[asking].text : ''}
        confirmLabel={asking ? CONFIRM[asking].button : ''}
        destructive={asking !== 'restore'}
        onConfirm={() => asking && void run(asking)}
      />
    </>
  )
}

export function AppUserDetail() {
  const { id = '' } = useParams()
  const user = useAppUser(id)
  return (
    <div className="mx-auto max-w-5xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2 pointer-coarse:h-11"><Link to="/app-users"><ChevronLeftIcon /> Back to app users</Link></Button>
      {isStatus(user.error, 404) ? (
        <EmptyState icon={<PhoneIcon />} title="User not found" description="They may have been permanently deleted." />
      ) : user.data ? (
        <Person data={user.data} />
      ) : user.isError ? (
        <ErrorState title="Could not load this user" description={user.error.message}><Button onClick={() => void user.refetch()}>Try again</Button></ErrorState>
      ) : (
        <div role="status" aria-label="Loading user" className={cn(glass, 'p-4')}><SkeletonText lines={6} /></div>
      )}
    </div>
  )
}
