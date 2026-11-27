import { NOTIFICATION_PARAMS, useMarkRead, useNotifications } from '@/api/inbox'
import { listQuery, useMeta } from '@/api/tickets'
import { ListPager, LoadingRows } from '@/components/list'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { BellIcon, CheckIcon } from '@/components/ui/icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { NoticeList } from '@/notifications/NoticeList'
import { showError } from '@/tickets/notices'

const FILTERS = ['filter', 'kind']

export function Notifications() {
  const { params, change, clear } = useListFilters(FILTERS)
  const notices = useNotifications(listQuery(params, NOTIFICATION_PARAMS))
  const kinds = useMeta().data?.notification_kinds ?? []
  const all = useMarkRead()
  const data = notices.data
  const unreadOnly = params.get('filter') === 'unread'
  const filtered = unreadOnly || !!params.get('kind')

  const pick = (label: string, name: string, any: string, options: { value: string; label: string }[]) => (
    <Select value={params.get(name) ?? 'any'} onValueChange={(v) => change({ [name]: v === 'any' ? '' : v })}>
      <SelectTrigger aria-label={label} className="w-48 bg-card pointer-coarse:h-11"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="any">{any}</SelectItem>
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
        <p aria-live="polite" className="text-sm text-muted-foreground">{data && `${data.unread} unread`}</p>
        {!!data?.unread && (
          <Button variant="outline" size="sm" className="ml-auto pointer-coarse:h-11" loading={all.isPending} onClick={() => all.mutate(undefined, { onError: showError })}>
            {!all.isPending && <CheckIcon />} Mark all read
          </Button>
        )}
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {pick('Show', 'filter', 'All', [{ value: 'unread', label: 'Unread only' }])}
        {pick('Type', 'kind', 'Every type', kinds)}
      </div>
      {notices.isError ? (
        <ErrorState title="Could not load notifications" description={notices.error.message}>
          <Button onClick={() => void notices.refetch()}>Try again</Button>
        </ErrorState>
      ) : !data || (notices.isPlaceholderData && data.results.length === 0) ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading notifications" /></div>
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={<BellIcon />}
          title={unreadOnly ? 'Nothing unread' : filtered ? 'No notifications match' : 'No notifications yet'}
          description={filtered ? 'Change or clear the filters to see more.' : 'What needs your attention will show here.'}
          action={filtered ? <Button variant="outline" onClick={clear}>Clear filters</Button> : undefined}
        />
      ) : (
        <>
          <NoticeList label="Notifications" notices={data.results} className={cn(glass, 'overflow-hidden p-1 transition-opacity', notices.isPlaceholderData && 'opacity-60')} />
          <ListPager params={params} change={change} data={data} noun="Notifications" />
        </>
      )}
    </div>
  )
}
