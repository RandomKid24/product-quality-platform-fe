import { PageHeader } from '@/components/ui/app-shell'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ERROR_FILTER_KEYS, ERROR_PARAMS, useErrors, type ErrorItem } from '@/api/errors'
import { listQuery, useMeta, useTicketFilters, type Meta, type Option } from '@/api/tickets'
import { FilterBar } from '@/components/FilterBar'
import { ListPager, LoadingRows } from '@/components/list'
import { Button } from '@/components/ui/button'
import { MarkRead, UnreadDot } from '@/components/MarkRead'
import { Checkbox } from '@/components/ui/checkbox'
import { Sparkline } from '@/components/ui/charts'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { BugIcon, PlusIcon } from '@/components/ui/icons'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AddError } from '@/errors/AddError'
import { Flags } from '@/errors/flags'
import { formatDateTime } from '@/lib/format'
import { namedOptions } from '@/lib/options'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { Priority, StatusBadge } from '@/tickets/badges'

const SORTS: Option[] = [
  { value: '-last_seen', label: 'Last seen, newest first' },
  { value: 'last_seen', label: 'Last seen, oldest first' },
  { value: 'severity', label: 'Severity, worst first' }, // the server's order: plain "severity" is worst first
  { value: '-severity', label: 'Severity, mildest first' },
  { value: '-count', label: 'Most occurrences' },
  { value: 'count', label: 'Fewest occurrences' },
  { value: 'title', label: 'Title, A to Z' },
  { value: '-title', label: 'Title, Z to A' },
]

const total = (days: number[]) => days.reduce((sum, n) => sum + n, 0)

function Rows({ errors, meta, back, selected, onSelect }: {
  errors: ErrorItem[]; meta?: Meta; back: string; selected: number[]; onSelect: (ids: number[]) => void
}) {
  const navigate = useNavigate()
  // On a phone each row becomes a small block: severity and status on top, then the title, then the numbers.
  const cell = 'max-md:block max-md:p-0'
  return (
    <Table className="max-md:block">
      <TableHeader className="max-md:sr-only">
        <TableRow className="hover:bg-transparent">
          <TableHead><span className="sr-only">Selected</span></TableHead>
          <TableHead>Severity</TableHead>
          <TableHead className="w-full">Error</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Times</TableHead>
          <TableHead className="hidden text-right lg:table-cell">Users</TableHead>
          <TableHead className="hidden min-[1280px]:table-cell">Last 14 days</TableHead>
          <TableHead className="hidden lg:table-cell">Last seen</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="max-md:block">
        {errors.map((error) => (
          <TableRow
            key={error.id}
            className="cursor-pointer max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-3 max-md:gap-y-2 max-md:p-4"
            onClick={(event) => {
              // The title is the real link; this lets the rest of the row open it too. Nothing is loaded before a click.
              if ((event.target as HTMLElement).closest('a, button, label') || window.getSelection()?.toString()) return
              void navigate(`/errors/${error.id}`, { state: { back } })
            }}
          >
            <TableCell className={cn(cell, 'md:pr-0')}>
              <label className="-m-2 grid size-8 place-items-center pointer-coarse:size-11">
                <Checkbox aria-label={`Select ${error.title}`} checked={selected.includes(error.id)}
                  onCheckedChange={(on) => onSelect(on === true ? [...selected, error.id] : selected.filter((id) => id !== error.id))} />
              </label>
            </TableCell>
            <TableCell className={cell}><Priority value={error.severity} options={meta?.error_severities} /></TableCell>
            <TableCell className={cn(cell, 'max-md:order-last max-md:basis-full md:min-w-56')}>
              <p className="flex items-start gap-2">
                {error.is_unread && <UnreadDot />}
                <Link to={`/errors/${error.id}`} state={{ back }} className={cn('text-sm break-words [overflow-wrap:anywhere] hover:underline pointer-coarse:inline-block pointer-coarse:py-2', error.is_unread ? 'font-semibold' : 'font-medium')}>{error.title}</Link>
              </p>
              <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                <span className="font-mono">{error.error_type}</span>
                <span>{error.product.name}</span>
                <Flags error={error} />
                <span className="lg:hidden">Last seen {formatDateTime(error.last_seen)}</span>
              </p>
            </TableCell>
            <TableCell className={cn(cell, 'max-md:ml-auto')}><StatusBadge value={error.status} options={meta?.error_statuses} /></TableCell>
            <TableCell className={cn(cell, 'tabular-nums md:text-right')}>
              {error.occurrence_count.toLocaleString('en-IN')}<span className="text-muted-foreground md:hidden"> {error.occurrence_count === 1 ? 'time' : 'times'}</span>
            </TableCell>
            <TableCell className="hidden text-right tabular-nums lg:table-cell">{error.affected_user_count.toLocaleString('en-IN')}</TableCell>
            <TableCell className="hidden min-[1280px]:table-cell">
              {error.daily.every((n) => n === 0) ? <span className="text-xs text-muted-foreground">None</span> : (
                <span role="img" aria-label={`${total(error.daily)} in the last 14 days`} className="block h-8 w-24">
                  <Sparkline data={error.daily} fill={false} />
                </span>
              )}
            </TableCell>
            <TableCell className="hidden whitespace-nowrap text-muted-foreground lg:table-cell">{formatDateTime(error.last_seen)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function Errors() {
  const { params, change, clear } = useListFilters(ERROR_FILTER_KEYS)
  const query = listQuery(params, ERROR_PARAMS)
  const errors = useErrors(query)
  const meta = useMeta().data
  const products = useTicketFilters().data?.products // the same list: every product this person can open
  const filtered = ERROR_FILTER_KEYS.some((key) => params.get(key))
  const data = errors.data
  const [adding, setAdding] = useState(false)
  // Ticks belong to what is on screen: another page or filter starts empty.
  const [ticks, setTicks] = useState({ query, ids: [] as number[] })
  const selected = ticks.query === query ? ticks.ids.filter((id) => data?.results.some((e) => e.id === id)) : []
  const select = (ids: number[]) => setTicks({ query, ids })

  return (
    <>
      <PageHeader title="Errors" description={data && `${data.count} ${data.count === 1 ? 'error' : 'errors'}, ${data.open_count} open`}
        actions={<>{meta && !!products?.length && <Button className="pointer-coarse:h-11" onClick={() => setAdding(true)}><PlusIcon /> Add error</Button>}</>} />
      <FilterBar
        params={params}
        change={change}
        clear={clear}
        search={{ label: 'Search errors', placeholder: 'Search title' }}
        picks={[
          { key: 'status', label: 'Status', all: 'All statuses', options: meta?.error_statuses ?? [] },
          { key: 'severity', label: 'Severity', all: 'All severities', options: meta?.error_severities ?? [] },
          { key: 'product', label: 'Product', all: 'All products', options: namedOptions(products ?? []) },
        ]}
        toggle={{ key: 'regressed', label: data ? `Came back after a fix (${data.regressed_count})` : 'Came back after a fix' }}
        sorts={SORTS}
        defaultSort="-last_seen"
      />

      {errors.isError ? (
        <ErrorState title="Could not load errors" description={errors.error.message}>
          <Button onClick={() => void errors.refetch()}>Try again</Button>
        </ErrorState>
      ) : !data || (errors.isPlaceholderData && data.results.length === 0) ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading errors" /></div>
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={<BugIcon />}
          title={filtered ? 'No errors match' : 'No errors yet'}
          description={filtered ? 'Try a different search or remove a filter.' : 'Errors reported by your products will show here.'}
          action={filtered ? <Button variant="outline" onClick={clear}>Clear filters</Button> : undefined}
        />
      ) : (
        <>
          <div aria-busy={errors.isPlaceholderData} className={cn(glass, 'overflow-hidden transition-opacity', errors.isPlaceholderData && 'opacity-60')}>
            <div className="flex min-h-12 flex-wrap items-center gap-3 border-b px-4 py-2">
              <label className="flex min-h-8 items-center gap-3 text-sm text-muted-foreground pointer-coarse:min-h-11">
                <Checkbox aria-label="Select all errors on this page" checked={selected.length === data.results.length ? true : selected.length > 0 ? 'indeterminate' : false}
                  onCheckedChange={() => select(selected.length === data.results.length ? [] : data.results.map((e) => e.id))} />
                {selected.length ? `${selected.length} selected` : 'Select all'}
              </label>
              {selected.length > 0 && <div className="ml-auto"><MarkRead kind="error" ids={selected} onDone={() => select([])} /></div>}
            </div>
            <Rows errors={data.results} meta={meta} back={`/errors${query}`} selected={selected} onSelect={select} />
          </div>
          <ListPager params={params} change={change} data={data} noun="Errors" />
        </>
      )}
      {adding && meta && products && <AddError meta={meta} products={products} product={params.get('product') ?? ''} onClose={() => setAdding(false)} />}
    </>
  )
}
