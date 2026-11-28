import { PageHeader } from '@/components/PageHeader'
import { Link } from 'react-router'
import { logCsvUrl, useLog, useSheet } from '@/api/dsr'
import { useCan, useSession } from '@/api/session'
import { listQuery, type Option } from '@/api/tickets'
import { DateBox } from '@/components/DateBox'
import { LoadingRows } from '@/components/list'
import { Search } from '@/components/FilterBar'
import { SubNav } from '@/components/SubNav'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { ClipboardListIcon, DownloadIcon } from '@/components/ui/icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CopySummary } from '@/dsr/CopySummary'
import { EntryList } from '@/dsr/EntryList'
import { DSR_LINKS } from '@/dsr/links'
import { addDays, formatDate, todayInIndia } from '@/lib/format'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'

const RANGES: Option[] = [
  { value: 'today', label: 'Today' }, { value: 'yesterday', label: 'Yesterday' },
  { value: '7d', label: 'Last 7 days' }, { value: '30d', label: 'Last 30 days' },
  { value: 'custom', label: 'Chosen dates' },
]
const ME = 'me'

function Pick({ label, value, options, onChange }: { label: string; value: string; options: Option[]; onChange: (value: string) => void }) {
  return (
    <label className="grid gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} className="w-44 bg-card pointer-coarse:h-11"><SelectValue /></SelectTrigger>
        <SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
      </Select>
    </label>
  )
}

/** Owners and admins choose whose log. The ids come from the day sheet's team list. */
function PersonPick({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const me = useSession().data?.user.id
  const team = useSheet('').data?.team ?? []
  if (!team.length) return null
  const options = [{ value: ME, label: 'Me' }, { value: 'all', label: 'Everyone' },
    ...team.filter((t) => t.person.id !== me).map((t) => ({ value: String(t.person.id), label: t.person.name }))]
  return <Pick label="Person" value={value || ME} options={options} onChange={(v) => onChange(v === ME ? '' : v)} />
}

export function DsrLog() {
  const { params, change } = useListFilters([])
  const custom = params.has('from') || params.has('to')
  const query = listQuery(params, ['range', 'date', 'from', 'to', 'user_id', 'q'])
  const log = useLog(query)
  const data = log.data
  const everyone = params.get('user_id') === 'all'
  const seesAll = useCan('see_all_dsr')

  const pickRange = (range: string) => {
    if (range === 'custom') change({ range: '', date: '', from: data?.start ?? addDays(todayInIndia(), -6), to: data?.end ?? todayInIndia() })
    else change({ range: range === '7d' ? '' : range, date: '', from: '', to: '' })
  }
  const range = custom ? 'custom' : params.get('date') ? 'day' : params.get('range') ?? '7d'

  return (
    <div>
      <PageHeader icon={<ClipboardListIcon />} title="Daily status report" className="mb-3" />
      <SubNav label="DSR pages" links={DSR_LINKS} />
      <div className={cn(glass, 'mb-4 flex flex-wrap items-end gap-2 p-2')}>
        <Pick label="Dates" value={range} options={range === 'day' ? [...RANGES, { value: 'day', label: 'One day' }] : RANGES} onChange={pickRange} />
        {custom && (
          <>
            <DateBox label="From" value={params.get('from') ?? ''} onDone={(from) => change({ from })} />
            <DateBox label="To" value={params.get('to') ?? ''} onDone={(to) => change({ to })} />
          </>
        )}
        {seesAll && <PersonPick value={params.get('user_id') ?? ''} onChange={(user_id) => change({ user_id })} />}
        <Search value={params.get('q') ?? ''} onChange={(q) => change({ q }, { replace: true })} label="Search the log" placeholder="Search task or notes" />
      </div>
      {log.isError ? (
        <ErrorState title="Could not load the log" description={log.error.message}><Button onClick={() => void log.refetch()}>Try again</Button></ErrorState>
      ) : !data ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading the log" /></div>
      ) : (
        <div aria-busy={log.isPlaceholderData} className={cn('grid gap-3 transition-opacity', log.isPlaceholderData && 'opacity-60')}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p aria-live="polite" className="text-sm text-muted-foreground">
              {formatDate(data.start)} to {formatDate(data.end)} · {data.count} {data.count === 1 ? 'entry' : 'entries'} · {data.completed} completed · {data.total_hours} h
            </p>
            <div className="flex flex-wrap gap-2">
              <CopySummary text={data.summary_text} />
              <Button asChild variant="outline" size="sm" className="bg-card pointer-coarse:h-11"><a href={logCsvUrl(query)} download><DownloadIcon /> Download CSV</a></Button>
            </div>
          </div>
          {data.truncated && <Alert>Too many entries to show. Only the newest {data.count} are here, and the totals count only these. Choose fewer dates.</Alert>}
          {data.days.length === 0 ? (
            <EmptyState icon={<ClipboardListIcon />} title="No entries" description="Try other dates, another person or a different search." />
          ) : data.days.map((d) => {
            const who = params.get('user_id')
            return (
              <section key={d.date} aria-label={formatDate(d.date)} className={cn(glass, 'overflow-hidden')}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 p-4 pb-0">
                  <h2 className="text-base font-semibold">
                    {everyone ? formatDate(d.date) : (
                      <Link to={`/dsr?${new URLSearchParams({ date: d.date, ...(who ? { user_id: who } : {}) })}`} className="hover:underline pointer-coarse:inline-block pointer-coarse:py-2">{formatDate(d.date)}</Link>
                    )}
                  </h2>
                  <p className="text-sm text-muted-foreground tabular-nums">{d.hours} h</p>
                </div>
                <EntryList entries={d.entries} showPerson={everyone} />
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
