import { useState } from 'react'
import { Link } from 'react-router'
import type { PresenceUser } from '@/api/system'
import { Avatar, AvatarGroup } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { RefreshIcon, UsersIcon, WifiOffIcon } from '@/components/ui/icons'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatTime } from '@/lib/format'
import type { Presence } from './usePresence'

const MODE = { connecting: 'Connecting', live: 'Live', reconnecting: 'Paused', offline: 'Offline' }

function People({ title, people, me, close }: { title: string; people: PresenceUser[]; me: number; close: () => void }) {
  if (people.length === 0) return null
  return (
    <section aria-label={title}>
      <h3 className="px-4 pt-3 pb-1 text-xs font-medium text-muted-foreground">{title} · {people.length}</h3>
      <ul>
        {people.map((p) => (
          <li key={p.user_id} className="flex gap-3 px-4 py-2">
            <Avatar name={p.name} status={p.status} />
            <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
              <p className="text-sm font-medium">{p.name}{p.user_id === me && <span className="font-normal text-muted-foreground"> (you)</span>}</p>
              <p className="text-xs text-muted-foreground">
                {p.ticket_id ? <Link to={`/tickets/${p.ticket_id}`} onClick={close} className="underline-offset-2 hover:underline pointer-coarse:inline-block pointer-coarse:py-2">{p.activity}</Link> : p.activity}
              </p>
              {(p.clocked_in_at || p.tickets_in_progress > 0) && (
                <p className="mt-1 flex flex-wrap gap-1">
                  {p.clocked_in_at && <Badge variant="outline">In since {formatTime(p.clocked_in_at)}</Badge>}
                  {p.tickets_in_progress > 0 && <Badge variant="outline">{p.tickets_in_progress} in progress</Badge>}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** "Who is online", in the top bar. Rows are in the server's order. */
export function Online({ presence: { users, mode }, me }: { presence: Presence; me: number }) {
  const [open, setOpen] = useState(false)
  const online = users.filter((u) => u.status === 'online')
  const close = () => setOpen(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label={`Who is online: ${online.length}`} className="flex items-center gap-2 rounded-md p-1.5 text-sm outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40 pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:justify-center">
          {online.length > 0 ? <span aria-hidden="true" className="hidden md:block"><AvatarGroup names={online.map((u) => u.name)} max={3} size="xs" /></span> : null}
          <UsersIcon className={online.length > 0 ? 'size-4 md:hidden' : 'size-4'} />
          <span className="font-medium">{online.length}</span>
          <span className="hidden text-muted-foreground lg:inline">online</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" aria-label="People online" className="max-h-[min(28rem,70dvh)] w-80 max-w-[calc(100vw-1rem)] overflow-y-auto p-0 pb-2">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <h2 className="text-sm font-semibold">Who is online</h2>
          <Badge variant={mode === 'live' ? 'success' : 'outline'}>{MODE[mode]}</Badge>
        </div>
        <People title="Online" people={online} me={me} close={close} />
        <People title="Away" people={users.filter((u) => u.status !== 'online')} me={me} close={close} />
        {users.length === 0 && (mode === 'live' ? (
          <p className="px-4 py-3 text-sm text-muted-foreground">Nobody else is on right now.</p>
        ) : mode === 'connecting' ? (
          <p className="px-4 py-3 text-sm text-muted-foreground">Connecting…</p>
        ) : (
          <div className="grid justify-items-start gap-3 px-4 py-4">
            <div className="flex items-start gap-3">
              <span aria-hidden className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"><WifiOffIcon className="size-4" /></span>
              <p className="text-sm"><span className="font-medium">{mode === 'offline' ? 'Signed out of live updates' : 'Live updates are paused'}</span><br /><span className="text-muted-foreground">{mode === 'offline' ? 'Sign in again to see who is online.' : 'The app keeps trying. You can also reload the page.'}</span></p>
            </div>
            <Button variant="outline" size="sm" className="bg-card" onClick={() => window.location.reload()}><RefreshIcon /> Reload</Button>
          </div>
        ))}
      </PopoverContent>
    </Popover>
  )
}
