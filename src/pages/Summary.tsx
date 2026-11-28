import { PageHeader } from '@/components/PageHeader'
import { useSummary, type Summary as Data } from '@/api/dashboards'
import { listQuery } from '@/api/tickets'
import { DateBox } from '@/components/DateBox'
import { AreaChart } from '@/components/ui/area-chart'
import { BarList } from '@/components/ui/bar-list'
import { Button } from '@/components/ui/button'
import { CalendarDaysIcon, BarChartIcon } from '@/components/ui/icons'
import { KpiStrip } from '@/components/ui/kpi-strip'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ActivityList, shortDay, words } from '@/dashboards/ActivityList'
import { formatDate, toIndiaInput } from '@/lib/format'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { Loaded, Panel } from '@/profile/Panel'

const RANGES = [{ days: 1, label: 'Today' }, { days: 7, label: 'Last 7 days' }, { days: 30, label: 'Last 30 days' }]
const indiaDay = (ago: number) => toIndiaInput(new Date(Date.now() - ago * 86_400_000).toISOString()).slice(0, 10)

const change = (k: Data['kpis'][number]) =>
  k.dir === 'flat' ? `Same as before (${k.before})` : k.pct === null ? `Was ${k.before} before` : `${k.dir === 'up' ? 'Up' : 'Down'} ${k.pct}% from ${k.before}`

const rate = (value: number | null) => (value === null ? 'Nothing to measure' : `${value}%`)

function More({ data: d }: { data: Data }) {
  const rows: [string, number | string][] = [
    ['Tickets resolved, of those created', rate(d.resolution_rate)], ['Errors fixed, of those captured', rate(d.error_fix_rate)],
    ['Ticket status changes', d.tickets_status_changed], ['Tickets assigned', d.tickets_assigned], ['Tickets started', d.tickets_in_progress], ['Tickets closed', d.tickets_closed],
    ['Errors investigated', d.errors_investigated], ['Errors ignored', d.errors_ignored], ['Feedback received', d.feedback_received], ['Survey answers', d.survey_responses],
    ['People who joined', d.members_joined], ['People removed', d.members_removed], ['Products created', d.products_created], ['Rules created', d.rules_created], ['API keys created', d.api_keys_created],
  ]
  return (
    <dl className="grid gap-x-4 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3 border-b py-1.5 text-sm"><dt className="text-muted-foreground">{label}</dt><dd className="tabular-nums">{value}</dd></div>
      ))}
    </dl>
  )
}

function Report({ data: d }: { data: Data }) {
  const types = Object.entries(d.by_type).map(([key, value]) => ({ label: words(key), value })).sort((a, b) => b.value - a.value)
  return (
    <div className="grid gap-3">
      {d.scope === 'mine' && <p className="text-sm text-muted-foreground">These figures count only what you did yourself.</p>}
      <KpiStrip items={d.kpis.map((k) => ({ label: k.label, value: k.value, hint: change(k) }))} />
      {d.total_events === 0 ? <p className="text-sm text-muted-foreground">Nothing happened from {formatDate(d.start_date)} to {formatDate(d.end_date)}.</p> : (
        <>
          <Panel id="daily" title="Each day">
            {d.daily.length === 0 ? <p className="text-sm text-muted-foreground">Daily figures show for ranges of up to 92 days.</p>
              : d.daily.length === 1 ? <p className="text-sm text-muted-foreground">Pick more than one day to see a chart.</p>
              : <AreaChart smooth={false} series={[{ name: 'Activity', data: d.daily.map((r) => r.total) }]} labels={d.daily.map((r) => shortDay(r.date, formatDate))} />}
          </Panel>
          <div className="grid items-start gap-3 md:grid-cols-2">
            <Panel id="more" title="In detail"><More data={d} /></Panel>
            <Panel id="types" title="What happened, by kind"><BarList items={types} /></Panel>
          </div>
          {d.products.length > 0 && (
            <Panel id="by-product" title="By product">
              <div role="region" aria-label="Figures by product" tabIndex={0} className="overflow-x-auto">
                <Table wrapperClassName="overflow-visible">
                  <TableHeader><TableRow>
                    {['Product', 'Tickets created', 'Tickets resolved', 'Errors captured', 'Errors resolved', 'Feedback'].map((h, i) => <TableHead key={h} className={cn(i > 0 && 'text-right')}>{h}</TableHead>)}
                  </TableRow></TableHeader>
                  <TableBody>
                    {d.products.map((r) => (
                      <TableRow key={r.product.id}>
                        <TableCell className="min-w-32 font-medium">{r.product.name}</TableCell>
                        {[r.tickets_created, r.tickets_resolved, r.errors_captured, r.errors_resolved, r.feedback].map((n, i) => <TableCell key={i} className="text-right tabular-nums">{n}</TableCell>)}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Panel>
          )}
          <Panel id="latest" title="Latest activity"><ActivityList rows={d.recent} label="Latest activity" empty="Nothing yet." /></Panel>
        </>
      )}
    </div>
  )
}

export function Summary() {
  const { params, change: set } = useListFilters(['start_date', 'end_date'])
  const summary = useSummary(listQuery(params, ['start_date', 'end_date']))
  const start = summary.data?.start_date ?? params.get('start_date') ?? ''
  const end = summary.data?.end_date ?? params.get('end_date') ?? ''
  return (
    <div>
      <PageHeader icon={<BarChartIcon />} title="Summary" className="mb-3" />
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <DateBox label="From" value={start} onDone={(value) => set({ start_date: value, end_date: end })} />
        <DateBox label="To" value={end} onDone={(value) => set({ start_date: start, end_date: value })} />
        {RANGES.map((r) => (
          <Button key={r.days} variant="outline" className="bg-card pointer-coarse:h-11" onClick={() => set({ start_date: indiaDay(r.days - 1), end_date: indiaDay(0) })}><CalendarDaysIcon /> {r.label}</Button>
        ))}
      </div>
      <Loaded query={summary} what="the summary">
        {(data) => <div aria-busy={summary.isPlaceholderData} className={cn(summary.isPlaceholderData && 'opacity-60')}><Report data={data} /></div>}
      </Loaded>
    </div>
  )
}
