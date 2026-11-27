// Based on befui's notification-center, fed by the server instead of a local list.
import { useState } from 'react'
import { Link } from 'react-router'
import { useBell, useMarkRead } from '@/api/inbox'
import { Button } from '@/components/ui/button'
import { BellIcon, CheckIcon } from '@/components/ui/icons'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { SkeletonText } from '@/components/ui/skeleton'
import { showError } from '@/tickets/notices'
import { NoticeList } from './NoticeList'

export function Bell() {
  const [open, setOpen] = useState(false)
  const bell = useBell()
  const all = useMarkRead()
  const unread = bell.data?.unread ?? 0
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} className="relative pointer-coarse:size-11">
          <BellIcon />
          {unread > 0 && <span aria-hidden className="absolute -top-0.5 -right-0.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] leading-4 font-semibold text-primary-foreground">{unread > 9 ? '9+' : unread}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" aria-label="Notifications" className="w-[min(22rem,calc(100vw-1.5rem))] p-0">
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <p className="text-sm font-semibold">Notifications</p>
          {unread > 0 && (
            <Button variant="ghost" size="sm" loading={all.isPending} onClick={() => all.mutate(undefined, { onError: showError })}>
              {!all.isPending && <CheckIcon />} Mark all read
            </Button>
          )}
        </div>
        <div className="max-h-[min(24rem,60vh)] overflow-y-auto p-1">
          {bell.data ? (
            bell.data.results.length === 0
              ? <p className="px-3 py-8 text-center text-sm text-muted-foreground">No notifications yet.</p>
              : <NoticeList label="Latest notifications" notices={bell.data.results} done={() => setOpen(false)} />
          ) : bell.isError ? (
            <div className="grid justify-items-center gap-2 px-3 py-6 text-center text-sm">
              <p role="alert">{bell.error.message}</p>
              <Button variant="outline" size="sm" onClick={() => void bell.refetch()}>Try again</Button>
            </div>
          ) : (
            <div role="status" aria-label="Loading notifications" className="p-3"><SkeletonText lines={4} /></div>
          )}
        </div>
        <Link to="/notifications" onClick={() => setOpen(false)} className="block border-t px-3 py-2.5 text-center text-sm text-accent-foreground underline">See all notifications</Link>
      </PopoverContent>
    </Popover>
  )
}
