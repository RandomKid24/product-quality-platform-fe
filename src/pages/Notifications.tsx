import { PageHeader } from '@/components/PageHeader'
import { NOTIFICATION_PARAMS, useMarkRead, useNotifications } from '@/api/inbox'
import { listQuery, useMeta } from '@/api/tickets'
import { ListPager, LoadingRows } from '@/components/list'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { BellIcon, CheckIcon, XIcon } from '@/components/ui/icons'
import { FilterBar } from '@/components/ui/filter-bar'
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

  return (
    <div>
      <PageHeader icon={<BellIcon />} title="Notifications" note={data && `${data.unread} unread`}>
        {!!data?.unread && (
          <Button variant="outline" size="sm" className="bg-card pointer-coarse:h-11" loading={all.isPending} onClick={() => all.mutate(undefined, { onError: showError })}>
            {!all.isPending && <CheckIcon />} Mark all read
          </Button>
        )}
      </PageHeader>
      <div className={cn(glass, 'mb-4 flex flex-wrap items-center gap-2 p-2')}>
        <FilterBar
          fields={[
            { key: 'filter', label: 'Show', options: [{ value: 'unread', label: 'Unread only' }] },
            { key: 'kind', label: 'Type', options: kinds },
          ]}
          value={{ filter: params.get('filter') ?? '', kind: params.get('kind') ?? '' }}
          onChange={(key, value) => change({ [key]: value })}
        />
        {filtered && <Button variant="ghost" size="sm" className="ml-auto pointer-coarse:h-11" onClick={clear}><XIcon /> Clear filters</Button>}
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
