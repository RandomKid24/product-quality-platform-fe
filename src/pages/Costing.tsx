import { Link } from 'react-router'
import { useEstimates } from '@/api/costing'
import { LoadingRows } from '@/components/list'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CalculatorIcon, PlusIcon } from '@/components/ui/icons'
import { formatDate, formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm [overflow-wrap:anywhere] tabular-nums">{value}</dd>
    </div>
  )
}

export function Costing() {
  const list = useEstimates()
  const rows = list.data?.results
  const add = <Button asChild><Link to="/costing/new"><PlusIcon /> New estimate</Link></Button>
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Cost estimates</h1>
        <div className="ml-auto">{add}</div>
      </div>
      {list.isError && !rows ? (
        <ErrorState title="Could not load estimates" description={list.error.message}>
          <Button onClick={() => void list.refetch()}>Try again</Button>
        </ErrorState>
      ) : !rows ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading estimates" /></div>
      ) : rows.length === 0 ? (
        <EmptyState icon={<CalculatorIcon />} title="No estimates yet" description="Work out what a project will cost and what to quote." action={add} />
      ) : (
        <ul className={cn(glass, 'divide-y overflow-hidden')}>
          {rows.map((e) => (
            <li key={e.id} className="grid gap-3 p-4">
              <div>
                <Link to={`/costing/${e.id}`} className="text-sm font-semibold [overflow-wrap:anywhere] hover:underline pointer-coarse:inline-block pointer-coarse:py-2">{e.name}</Link>
                <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{e.client_name && `${e.client_name}, `}quoted {formatDate(e.quote_date)}</p>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-6">
                <Figure label="Our cost" value={formatMoney(e.cost)} />
                <Figure label="Quoted price" value={formatMoney(e.price)} />
                <Figure label="Profit" value={formatMoney(e.profit)} />
                <Figure label="Margin" value={`${e.margin}%`} />
                {e.actual !== null && <Figure label="Actual price" value={formatMoney(e.actual)} />}
                {e.actual_minus_quoted !== null && <Figure label="Actual compared with quote" value={formatMoney(e.actual_minus_quoted)} />}
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
