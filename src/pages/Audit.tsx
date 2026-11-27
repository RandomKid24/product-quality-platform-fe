import { AUDIT_FILTER_KEYS, AUDIT_PARAMS, useAudit } from '@/api/dashboards'
import { listQuery } from '@/api/tickets'
import { DateBox } from '@/components/DateBox'
import { FilterBar } from '@/components/FilterBar'
import { ListPager, LoadingRows } from '@/components/list'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { HistoryIcon, XIcon } from '@/components/ui/icons'
import { KpiStrip } from '@/components/ui/kpi-strip'
import { ActivityList, words } from '@/dashboards/ActivityList'
import { namedOptions } from '@/lib/options'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'

const PRESETS = [{ value: 'today', label: 'Today' }, { value: '7d', label: 'Last 7 days' }, { value: '30d', label: 'Last 30 days' }]
const CATEGORIES = ['security', 'issues', 'finance', 'attendance', 'system'].map((value) => ({ value, label: words(value) }))

export function Audit() {
  const { params, change, clear } = useListFilters(AUDIT_FILTER_KEYS)
  const audit = useAudit(listQuery(params, AUDIT_PARAMS))
  const data = audit.data
  const filtered = AUDIT_FILTER_KEYS.some((key) => params.get(key))
  const preset = params.get('preset')
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Audit log</h1>
        <p aria-live="polite" className="text-sm text-muted-foreground">{data && `${data.count} ${data.count === 1 ? 'entry' : 'entries'}`}</p>
      </div>
      {data && (
        <div className="mb-4">
          <KpiStrip items={[
            { label: 'All entries', value: data.stats.total },
            { label: 'Today', value: data.stats.today },
            { label: 'People', value: data.stats.actors },
            { label: 'Security', value: data.stats.security },
          ]} />
        </div>
      )}
      <FilterBar params={params} change={change} clear={clear} search={{ label: 'Search the audit log', placeholder: 'Search words' }}
        picks={[
          { key: 'category', label: 'Category', all: 'Any category', options: CATEGORIES },
          { key: 'type', label: 'Event', all: 'Any event', options: data?.event_types ?? [] },
          { key: 'actor', label: 'Person', all: 'Anyone', options: namedOptions(data?.members ?? []) },
          { key: 'preset', label: 'Period', all: 'Any time', options: PRESETS },
        ]} />
      <div className="-mt-2 mb-4 flex flex-wrap items-end gap-2">
        {/* A period from the list above wins over these two, so choosing a date drops it. */}
        <DateBox label="From" value={preset ? '' : params.get('from') ?? ''} onDone={(from) => change({ from, preset: '' })} />
        <DateBox label="To" value={preset ? '' : params.get('to') ?? ''} onDone={(to) => change({ to, preset: '' })} />
        {(params.get('from') || params.get('to')) && <Button variant="ghost" onClick={() => change({ from: '', to: '' })}><XIcon /> Clear dates</Button>}
      </div>
      {audit.isError ? (
        <ErrorState title="Could not load the audit log" description={audit.error.message}><Button onClick={() => void audit.refetch()}>Try again</Button></ErrorState>
      ) : !data || (audit.isPlaceholderData && data.results.length === 0) ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading the audit log" /></div>
      ) : data.results.length === 0 ? (
        <EmptyState icon={<HistoryIcon />} title={filtered ? 'No entries match' : 'Nothing in the log yet'}
          description={filtered ? 'Try different filters.' : 'What people do in this company will show here.'}
          action={filtered ? <Button variant="outline" onClick={clear}>Clear filters</Button> : undefined} />
      ) : (
        <>
          <div aria-busy={audit.isPlaceholderData} className={cn(glass, 'px-4 py-2', audit.isPlaceholderData && 'opacity-60')}>
            <ActivityList rows={data.results} label="Audit entries" empty="" />
          </div>
          <ListPager params={params} change={change} data={data} noun="Entries" />
        </>
      )}
    </div>
  )
}
