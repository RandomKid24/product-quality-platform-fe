import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useMarkRead, type Notification } from '@/api/inbox'
import { appPath } from '@/lib/appPath'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { showError } from '@/tickets/notices'

const ROW = 'flex w-full items-start gap-2.5 px-3 py-2.5 text-left'

function Row({ notice, done }: { notice: Notification; done?: () => void }) {
  const mark = useMarkRead()
  const navigate = useNavigate()
  const path = appPath(notice.url)
  const body: ReactNode = (
    <>
      <span aria-hidden className={cn('mt-1.5 size-2 shrink-0 rounded-full', !notice.read && 'bg-primary')} />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className={cn('text-sm [overflow-wrap:anywhere]', notice.read ? 'text-muted-foreground' : 'font-medium')}>
          {!notice.read && <span className="sr-only">Unread: </span>}{notice.title}
        </span>
        {notice.body && <span className="line-clamp-2 text-xs text-muted-foreground [overflow-wrap:anywhere]">{notice.body}</span>}
        <span className="text-xs text-muted-foreground">{formatDateTime(notice.created_at)}</span>
      </span>
    </>
  )
  // Nothing to do and nowhere to go: plain text, not a button.
  if (notice.read && !path) return <div className={ROW}>{body}</div>
  const open = () => {
    if (!notice.read) mark.mutate(notice.id, { onError: showError })
    if (path) {
      done?.()
      void navigate(path)
    }
  }
  return (
    <button type="button" disabled={mark.isPending} onClick={open} className={cn(ROW, 'rounded-md outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring')}>
      {body}
    </button>
  )
}

/** `done` runs when a row leads somewhere, to close the bell. */
export function NoticeList({ label, notices, done, className }: { label: string; notices: Notification[]; done?: () => void; className?: string }) {
  return (
    <ul aria-label={label} className={cn('divide-y', className)}>
      {notices.map((n) => <li key={n.id}><Row notice={n} done={done} /></li>)}
    </ul>
  )
}
