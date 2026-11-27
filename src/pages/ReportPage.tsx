import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { isStatus } from '@/api/client'
import { downloadUrl, REPORT_PARAMS, useReport, useReports, type Report } from '@/api/reports'
import { listQuery, type Option } from '@/api/tickets'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { ChevronLeftIcon, DownloadIcon, FileTextIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SkeletonText } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/format'
import { namedOptions } from '@/lib/options'
import { useListFilters, type Change } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'

const CHOSEN = 'chosen'
const ALL = 'all'

function Pick({ label, value, options, onChange }: { label: string; value: string; options: Option[]; onChange: (value: string) => void }) {
  return (
    <div className="grid gap-1">
      <span aria-hidden className="text-xs text-muted-foreground">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} className="min-w-44 bg-card pointer-coarse:h-11"><SelectValue /></SelectTrigger>
        <SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  )
}

/** Keeps what is being typed, and passes it on only once it is a whole date with a four-digit year. */
function DateBox({ label, value, onDone }: { label: string; value: string; onDone: (value: string) => void }) {
  const [typed, setTyped] = useState(value)
  const [shown, setShown] = useState(value)
  // The address changed underneath (back button): show what it says.
  if (value !== shown) {
    setShown(value)
    setTyped(value)
  }
  return (
    <label className="grid gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <Input type="date" className="w-44 bg-card pointer-coarse:h-11" value={typed}
        onChange={(e) => {
          setTyped(e.target.value)
          if (/^(19|20)\d\d-/.test(e.target.value)) onDone(e.target.value)
        }}
        onBlur={() => !typed && setTyped(value)} />
    </label>
  )
}

function Filters({ report, periods, params, change }: { report: Report; periods: Option[]; params: URLSearchParams; change: Change }) {
  const has = (name: string) => report.filters.includes(name)
  // What the address asks for wins, so the boxes change at once while the new result loads.
  const chosen = !params.get('period') && !!(params.get('start') || params.get('end'))
  const period = chosen ? CHOSEN : params.get('period') || report.period || '30d'
  const date = (key: 'start' | 'end', label: string) => (
    <DateBox label={label} value={params.get(key) ?? ''} onDone={(next) => change({ [key]: next }, { replace: true })} />
  )
  const everyone = (key: 'product' | 'person', label: string, all: string, list: { id: number; name: string }[]) => (
    <Pick label={label} value={params.get(key) || ALL} options={[{ value: ALL, label: all }, ...namedOptions(list)]}
      onChange={(next) => change({ [key]: next === ALL ? '' : next })} />
  )
  if (report.filters.length === 0) return null
  return (
    <div className="flex flex-wrap items-end gap-3">
      {has('period') && (
        <>
          <Pick label="Period" value={period} options={[...periods, { value: CHOSEN, label: 'Chosen dates' }]}
            onChange={(next) => change(next === CHOSEN ? { period: '', start: report.start, end: report.end } : { period: next, start: '', end: '' })} />
          {chosen && <>{date('start', 'From')}{date('end', 'To')}</>}
        </>
      )}
      {has('product') && everyone('product', 'Product', 'All products', report.products)}
      {has('person') && everyone('person', 'Person', 'Everyone', report.people)}
    </div>
  )
}

function Result({ report }: { report: Report }) {
  const right = (i: number) => (report.numeric_columns.includes(i) ? 'text-right tabular-nums' : undefined)
  return (
    <>
      {report.kpis.length > 0 && (
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {report.kpis.map((kpi, i) => (
            <div key={i} className="min-w-0 rounded-lg border bg-card p-3">
              <dt className="text-xs text-muted-foreground">{kpi.label}</dt>
              <dd className="text-xl font-semibold [overflow-wrap:anywhere] tabular-nums">{kpi.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {report.total > report.limit && (
        <p role="status" className="text-sm">Showing the first {report.limit} of {report.total} rows. The download has all of them.</p>
      )}
      {report.rows.length === 0 ? (
        <EmptyState icon={<FileTextIcon />} title="No rows" description="Nothing matches these filters." />
      ) : (
        // A wide table scrolls inside its own box, never the page. It takes focus so the keyboard can scroll it.
        <div data-scrolls tabIndex={0} role="region" aria-label="Report rows" className="overflow-x-auto rounded-xl border bg-card focus-visible:ring-3 focus-visible:ring-ring/25">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {report.columns.map((column, i) => <TableHead key={i} className={cn('whitespace-nowrap', right(i))}>{column}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.rows.map((row, r) => (
                <TableRow key={r}>
                  {row.map((cell, i) => <TableCell key={i} className={cn('align-top', right(i) ?? 'max-w-96 min-w-28 break-words')}>{cell}</TableCell>)}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {report.note && <p className="text-xs text-muted-foreground">{report.note}</p>}
    </>
  )
}

function One({ id }: { id: string }) {
  const { params, change } = useListFilters(REPORT_PARAMS)
  const query = listQuery(params, REPORT_PARAMS)
  const report = useReport(id, query)
  const periods = useReports().data?.periods ?? []
  const data = report.data

  if (isStatus(report.error, 404)) return <EmptyState icon={<FileTextIcon />} title="Report not found" description="There is no report at this address." />
  return (
    <div className="grid gap-3">
      <header className={cn(glass, 'grid gap-4 p-4 nav:p-5')}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight">{data?.title ?? 'Report'}</h1>
            {data && <p className="text-sm text-muted-foreground">{data.blurb}</p>}
            {data?.filters.includes('period') && <p className="text-sm text-muted-foreground">{formatDate(data.start)} to {formatDate(data.end)}</p>}
          </div>
          {data && !report.isError && (
            <div className="flex flex-wrap gap-2">
              {(['csv', 'xlsx'] as const).map((format) => (
                <Button key={format} asChild variant="outline" size="sm" className="bg-card pointer-coarse:h-11">
                  <a href={downloadUrl(id, query, format)} download><DownloadIcon /> Download {format === 'csv' ? 'CSV' : 'Excel'}</a>
                </Button>
              ))}
            </div>
          )}
        </div>
        {data && <Filters report={data} periods={periods} params={params} change={change} />}
      </header>
      {report.isError ? (
        <ErrorState title="Could not load this report" description={report.error.message}>
          <Button onClick={() => void report.refetch()}>Try again</Button>
        </ErrorState>
      ) : !data ? (
        <div role="status" aria-label="Loading report" className={cn(glass, 'p-4')}><SkeletonText lines={8} /></div>
      ) : (
        <div aria-busy={report.isPlaceholderData} className={cn('grid min-w-0 gap-3 transition-opacity', report.isPlaceholderData && 'opacity-60')}>
          <Result report={data} />
        </div>
      )}
    </div>
  )
}

export function ReportPage() {
  const { key = '' } = useParams()
  return (
    <div className="mx-auto max-w-6xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to="/reports"><ChevronLeftIcon /> All reports</Link></Button>
      <One key={key} id={key} />
    </div>
  )
}
