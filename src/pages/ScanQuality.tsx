import { QUALITY_PARAMS, qualityExportUrl, useScanQuality, type CompareRow, type QualityRow, type ScanQuality as Quality } from '@/api/platform'
import { listQuery, type Option } from '@/api/tickets'
import { DateBox } from '@/components/DateBox'
import { LoadingRows } from '@/components/list'
import { Badge } from '@/components/ui/badge'
import { BarList } from '@/components/ui/bar-list'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { GaugeIcon, XIcon } from '@/components/ui/icons'
import { KpiStrip } from '@/components/ui/kpi-strip'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { AppUsersHeader, ExportButton } from '@/platform/parts'
import { confidence, percent } from '@/platform/words'

const FILTER_KEYS = ['version', 'a', 'b', 'from', 'to', 'mode', 'parser']
const MODES: Option[] = [{ value: 'front', label: 'Front only' }, { value: 'front+back', label: 'Front and back' }]
const PARSERS: Option[] = [{ value: 'ai', label: 'AI reading' }, { value: 'import', label: 'Import' }, { value: 'local', label: 'On the phone' }]
/** The select needs a value for "no filter"; it never reaches the address. */
const ALL = 'all'

function Pick({ label, all, value, options, onChange }: { label: string; all: string; value: string; options: Option[]; onChange: (value: string) => void }) {
  return (
    <div className="grid gap-1">
      <span className="text-xs text-muted-foreground" aria-hidden>{label}</span>
      <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? '' : next)}>
        <SelectTrigger aria-label={label} className="w-44 bg-card pointer-coarse:h-11"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{all}</SelectItem>
          {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

const NUMBER = 'text-right tabular-nums whitespace-nowrap'

/** A wide table scrolls inside its own box, which the keyboard can reach. */
function Scroller({ label, children }: { label: string; children: React.ReactNode }) {
  return <div role="region" aria-label={label} tabIndex={0} className={cn(glass, 'overflow-x-auto p-2 outline-none focus-visible:ring-2 focus-visible:ring-ring')}>{children}</div>
}

function OneTable({ rows }: { rows: QualityRow[] }) {
  return (
    <Table aria-label="Fields, most fixed first" wrapperClassName="overflow-visible">
      <TableHeader>
        <TableRow>
          <TableHead>Field</TableHead>
          {['Fix rate', 'Confidence', 'Scans', 'Correct', 'Edited', 'Added', 'Removed', 'Format fixed'].map((h) => <TableHead key={h} className="text-right whitespace-nowrap">{h}</TableHead>)}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.field}>
            <TableCell className="font-medium whitespace-nowrap">{r.label}</TableCell>
            <TableCell className={cn(NUMBER, 'font-semibold')}>{percent(r.fix_rate)}</TableCell>
            <TableCell className={NUMBER}>{confidence(r.confidence)}</TableCell>
            {[r.scans, r.ok, r.edited, r.added, r.removed, r.fixed_format].map((n, i) => <TableCell key={i} className={NUMBER}>{n}</TableCell>)}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** Lower is better, said in words as well as colour. */
function Change({ row }: { row: CompareRow }) {
  if (row.change === null) return <span className="text-muted-foreground">Not reported</span>
  const points = `${row.change > 0 ? '+' : ''}${row.change} points`
  return (
    <span className="inline-flex items-center gap-2">
      {points}
      {row.tone && <Badge variant={row.tone === 'good' ? 'success' : 'danger'}>{row.tone === 'good' ? 'Better' : 'Worse'}</Badge>}
    </span>
  )
}

function CompareTable({ data }: { data: Quality }) {
  return (
    <Table aria-label="Versions side by side" wrapperClassName="overflow-visible">
      <TableHeader>
        <TableRow>
          <TableHead>Field</TableHead>
          {[`Fix rate, ${data.a}`, `Fix rate, ${data.b}`, 'Change', `Confidence, ${data.a}`, `Confidence, ${data.b}`].map((h) => <TableHead key={h} className="text-right whitespace-nowrap">{h}</TableHead>)}
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.compare_rows.map((r) => (
          <TableRow key={r.field}>
            <TableCell className="font-medium whitespace-nowrap">{r.label}</TableCell>
            <TableCell className={NUMBER}>{percent(r.a.fix_rate)}</TableCell>
            <TableCell className={NUMBER}>{percent(r.b.fix_rate)}</TableCell>
            <TableCell className={NUMBER}><Change row={r} /></TableCell>
            <TableCell className={NUMBER}>{confidence(r.a.confidence)}</TableCell>
            <TableCell className={NUMBER}>{confidence(r.b.confidence)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

const NothingHere = ({ title, description }: { title: string; description: string }) => <EmptyState icon={<GaugeIcon />} title={title} description={description} />

function Results({ data }: { data: Quality }) {
  if (!data.has_any) return <NothingHere title="No scans reported yet" description="The app reports which fields people had to fix after a scan. They will show here." />
  if (data.view === 'compare') {
    if (data.compare_rows.length === 0) return <NothingHere title="Choose two versions" description="Pick version A and version B to see them side by side." />
    return (
      <div className="grid gap-3">
        <KpiStrip items={[
          { label: `Fix rate, ${data.a}`, value: percent(data.a_rate), hint: `${data.a_scans} scans` },
          { label: `Fix rate, ${data.b}`, value: percent(data.b_rate), hint: `${data.b_scans} scans` },
        ]} />
        <p className="text-sm text-muted-foreground">Change is B minus A in points. Lower is better.</p>
        <Scroller label="Comparison table"><CompareTable data={data} /></Scroller>
      </div>
    )
  }
  if (data.scans === 0) return <NothingHere title="No scans match" description="Try different filters." />
  const fixed = data.rows.filter((r) => r.fix_rate !== null)
  return (
    <div className="grid gap-3">
      <KpiStrip items={[{ label: 'Scans', value: data.scans }, { label: 'Fix rate', value: percent(data.rate), hint: 'Lower is better' }]} />
      <div className="grid items-start gap-3 md:grid-cols-2">
        {fixed.length > 0 && (
          <section aria-labelledby="most-fixed" className={cn(glass, 'grid gap-3 p-4')}>
            <h2 id="most-fixed" className="text-base font-semibold">Fields people fix most</h2>
            <BarList items={fixed.map((r) => ({ label: r.label, value: r.fix_rate! }))} format={(n) => `${n}%`} />
          </section>
        )}
        {data.per_version.length > 0 && (
          <section aria-labelledby="busiest" className={cn(glass, 'grid gap-3 p-4')}>
            <h2 id="busiest" className="text-base font-semibold">Scans by app version</h2>
            <BarList items={data.per_version.map((v) => ({ label: v.app_version, value: v.n }))} />
          </section>
        )}
      </div>
      <Scroller label="All fields table"><OneTable rows={data.rows} /></Scroller>
    </div>
  )
}

export function ScanQuality() {
  const { params, change } = useListFilters(FILTER_KEYS)
  const query = listQuery(params, QUALITY_PARAMS)
  const quality = useScanQuality(query)
  const data = quality.data
  const comparing = params.get('view') === 'compare'
  const get = (key: string) => params.get(key) ?? ''
  const versions = data?.versions ?? []
  const filtered = FILTER_KEYS.some(get)
  const clear = () => change(Object.fromEntries(FILTER_KEYS.map((key) => [key, ''])))

  return (
    <div className="mx-auto max-w-5xl">
      <AppUsersHeader action={<ExportButton href={qualityExportUrl(query)} />} />
      <div role="group" aria-label="Show" className="mb-3 flex flex-wrap gap-2">
        <Button variant={comparing ? 'ghost' : 'secondary'} aria-pressed={!comparing} className="pointer-coarse:h-11" onClick={() => change({ view: '', a: '', b: '' })}><GaugeIcon /> One version</Button>
        <Button variant={comparing ? 'secondary' : 'ghost'} aria-pressed={comparing} className="pointer-coarse:h-11" onClick={() => change({ view: 'compare', version: '' })}><GaugeIcon /> Compare two</Button>
      </div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        {comparing ? (
          <>
            <Pick label="Version A" all="Choose a version" value={get('a')} options={versions} onChange={(a) => change({ a })} />
            <Pick label="Version B" all="Choose a version" value={get('b')} options={versions} onChange={(b) => change({ b })} />
          </>
        ) : (
          <Pick label="App version" all="All versions" value={get('version')} options={versions} onChange={(version) => change({ version })} />
        )}
        <Pick label="Sides scanned" all="Any" value={get('mode')} options={MODES} onChange={(mode) => change({ mode })} />
        <Pick label="Read by" all="Any" value={get('parser')} options={PARSERS} onChange={(parser) => change({ parser })} />
        <DateBox label="Scans from" value={get('from')} onDone={(from) => change({ from })} />
        <DateBox label="Scans to" value={get('to')} onDone={(to) => change({ to })} />
        {filtered && <Button variant="ghost" className="pointer-coarse:h-11" onClick={clear}><XIcon /> Clear filters</Button>}
      </div>
      {quality.isError ? (
        <ErrorState title="Could not load scan quality" description={quality.error.message}><Button onClick={() => void quality.refetch()}>Try again</Button></ErrorState>
      ) : !data ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading scan quality" /></div>
      ) : (
        <div aria-busy={quality.isPlaceholderData} className={cn('transition-opacity', quality.isPlaceholderData && 'opacity-60')}><Results data={data} /></div>
      )}
    </div>
  )
}
