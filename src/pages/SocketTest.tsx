import { socketUrl, useSocketTest, type LogLine, type SocketState } from '@/api/socketTest'
import { PageHeader } from '@/components/ui/app-shell'
import { Alert } from '@/components/ui/alert'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { glass } from '@/components/ui/floating-shell'
import { PlugIcon, PowerIcon, SendIcon, TrashIcon, UsersIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

const LABEL: Record<SocketState, { text: string; variant: 'default' | 'info' | 'success' | 'danger' }> = {
  idle: { text: 'Not connected', variant: 'default' },
  connecting: { text: 'Connecting', variant: 'info' },
  open: { text: 'Connected', variant: 'success' },
  closed: { text: 'Closed', variant: 'danger' },
}
const TONE: Record<LogLine['kind'], string> = { info: 'text-muted-foreground', in: 'text-foreground', out: 'text-primary', error: 'text-destructive' }
const ARROW: Record<LogLine['kind'], string> = { info: '·', in: '←', out: '→', error: '!' }
const time = (d: Date) => d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata' })

export function SocketTest() {
  const s = useSocketTest()
  const live = s.state === 'open'
  const busy = s.state === 'connecting'
  const badge = LABEL[s.state]
  return (
    <>
      <PageHeader title="Socket test" description="Checks the live presence connection from this browser, with your sign-in."
        actions={
          <div className="flex flex-wrap gap-2">
            {live || busy
              ? <Button variant="outline" onClick={s.disconnect}><PowerIcon />Disconnect</Button>
              : <Button onClick={s.connect}><PlugIcon />Connect</Button>}
            <Button variant="outline" disabled={!live} onClick={s.ping}><SendIcon />Send ping</Button>
          </div>
        } />

      {s.problem && <Alert variant="danger" className="mb-4">{s.problem}</Alert>}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-label="Log" className={cn(glass, 'min-w-0')}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
            <div className="grid min-w-0 gap-1">
              <h2 className="text-base font-semibold">Log</h2>
              <p className="font-mono text-xs text-muted-foreground [overflow-wrap:anywhere]">{socketUrl()}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={badge.variant} dot>{badge.text}</Badge>
              <Button variant="ghost" size="icon" aria-label="Clear the log" disabled={s.log.length === 0} onClick={s.clear}><TrashIcon /></Button>
            </div>
          </div>
          {s.log.length === 0 ? (
            <EmptyState icon={<PlugIcon />} title="Nothing yet" description="Press Connect. Every message that goes out or comes in shows here." />
          ) : (
            <ol className="max-h-[28rem] divide-y overflow-y-auto font-mono text-xs">
              {s.log.map((l) => (
                <li key={l.id} className={cn('flex gap-3 px-4 py-2', TONE[l.kind])}>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{time(l.at)}</span>
                  <span aria-hidden className="shrink-0">{ARROW[l.kind]}</span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">{l.text}</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section aria-label="Online now" className={cn(glass, 'min-w-0 self-start')}>
          <div className="flex items-center justify-between gap-2 border-b p-4">
            <h2 className="text-base font-semibold">Online now</h2>
            {live && <Badge variant="outline">{s.users.length}</Badge>}
          </div>
          {s.users.length === 0 ? (
            <EmptyState icon={<UsersIcon />} title={live ? 'No one listed' : 'Connect to see who is online'} description="The server sends this list when the socket opens." />
          ) : (
            <ul className="divide-y">
              {s.users.map((u) => (
                <li key={u.user_id} className="flex items-center gap-3 p-4">
                  <Avatar name={u.name} status={u.status === 'online' ? 'online' : u.status === 'away' ? 'away' : 'offline'} />
                  <div className="grid min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{u.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{u.activity || u.username}</p>
                  </div>
                  <Badge variant="outline" className="capitalize">{u.role}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
