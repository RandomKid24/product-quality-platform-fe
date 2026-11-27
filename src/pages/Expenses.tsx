import { useState } from 'react'
import { Link } from 'react-router'
import { EXPENSE_FILTER_KEYS, EXPENSE_PARAMS, expensesCsvUrl, useLedger, useSalaryAll, type Ledger, type SalaryAll } from '@/api/expenses'
import { listQuery, useMeta } from '@/api/tickets'
import { FilterBar } from '@/components/FilterBar'
import { LoadingRows } from '@/components/list'
import { Alert } from '@/components/ui/alert'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { DownloadIcon, PlusIcon, ReceiptIcon, WalletIcon, CheckIcon } from '@/components/ui/icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { formatDate, formatMoney } from '@/lib/format'
import { namedOptions } from '@/lib/options'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { ExpenseTags } from '@/expenses/Tags'
import { showError } from '@/tickets/notices'

const SMALL = 'bg-card pointer-coarse:h-11'
type Asked = SalaryAll & { name: string; description: string }

function Summary({ data, stale, ask, filters }: {
  data: Ledger; stale: boolean; ask: (asked: Asked) => void; filters: { category: string; q: string; words: string }
}) {
  // The filters in words, so the person sees exactly what "all" covers.
  const pay = (paid_by: number, name: string, mode: SalaryAll['mode']) =>
    ask({ paid_by, name, mode, month: data.month, category: filters.category, q: filters.q, description: `Every unpaid expense ${name} paid in: ${filters.words}.` })
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <section aria-labelledby="by-person" className={cn(glass, 'grid content-start gap-3 p-4')}>
        <div>
          <h2 id="by-person" className="text-base font-semibold">{data.period_label}</h2>
          <p className="text-2xl font-semibold tabular-nums">{formatMoney(data.total)}</p>
          <p className="text-sm text-muted-foreground">{data.count} {data.count === 1 ? 'expense' : 'expenses'}</p>
        </div>
        <ul className="divide-y">
          {data.by_person.map((p) => (
            <li key={p.person.id} aria-label={p.person.name} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2 text-sm">
              <span className="min-w-0 flex-1 basis-24 [overflow-wrap:anywhere]">{p.person.name}</span>
              <span className="font-semibold tabular-nums">{formatMoney(p.total)}</span>
              {p.can_add && (
                <span className="flex w-full flex-wrap gap-2">
                  <Button size="sm" variant="outline" className={SMALL} disabled={stale} onClick={() => pay(p.person.id, p.person.name, 'salary')}><WalletIcon /> Add all to salary</Button>
                  <Button size="sm" variant="outline" className={SMALL} disabled={stale} onClick={() => pay(p.person.id, p.person.name, 'direct')}><CheckIcon /> Mark all paid back</Button>
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
      <div className="grid content-start gap-3">
        {data.by_category.length > 0 && (
          <section aria-labelledby="by-category" className={cn(glass, 'grid gap-1 p-4')}>
            <h2 id="by-category" className="text-base font-semibold">By category</h2>
            <ul>
              {data.by_category.map((c) => (
                <li key={c.name} className="flex justify-between gap-3 py-1 text-sm">
                  <span className="min-w-0 [overflow-wrap:anywhere]">{c.name}</span>
                  <span className="tabular-nums">{formatMoney(c.total)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {data.to_pay.length > 0 && (
          <section aria-labelledby="to-pay" className={cn(glass, 'grid gap-1 p-4')}>
            <h2 id="to-pay" className="text-base font-semibold">Still to pay</h2>
            <p className="text-xs text-muted-foreground">All pay cycles, whatever the filters.</p>
            <ul>
              {data.to_pay.map((o) => (
                <li key={o.month} className="flex flex-wrap justify-between gap-x-3 py-1 text-sm">
                  <Link to={`/expenses?month=${o.month}`} className="hover:underline pointer-coarse:inline-block pointer-coarse:py-2">{o.label}</Link>
                  <span className="text-muted-foreground tabular-nums pointer-coarse:py-2">{o.count} · {formatMoney(o.total)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}

export function Expenses() {
  const { params, change, clear } = useListFilters(EXPENSE_FILTER_KEYS)
  const query = listQuery(params, EXPENSE_PARAMS)
  const ledger = useLedger(query)
  const categories = useMeta().data?.expense_categories ?? []
  const salaryAll = useSalaryAll()
  const [asked, setAsked] = useState<Asked | null>(null)
  const data = ledger.data
  const filtered = EXPENSE_FILTER_KEYS.some((key) => params.get(key))
  const month = params.get('month') ?? data?.month ?? ''
  const months = [{ month: 'all', label: 'All time' }, ...(data?.months ?? [])]
  if (month && !months.some((m) => m.month === month)) months.push({ month, label: month })

  const category = params.get('category') ?? ''
  const q = params.get('q') ?? ''
  const words = [
    data?.period_label,
    category && (categories.find((c) => c.value === category)?.label ?? category),
    q && `matching "${q}"`,
  ].filter(Boolean).join(', ')

  const confirm = () => {
    if (!asked) return
    const { name, description: _, ...body } = asked
    salaryAll.mutate(body, {
      onSuccess: ({ count }) => toast.success(count ? `${count} ${count === 1 ? 'expense' : 'expenses'} of ${name} updated` : 'Nothing was left to update'),
      onError: showError,
    })
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Expenses</h1>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {month && (
            <Select value={month} onValueChange={(next) => change({ month: next })}>
              <SelectTrigger aria-label="Pay cycle" className={cn(SMALL, 'w-48')}><SelectValue /></SelectTrigger>
              <SelectContent>{months.map((m) => <SelectItem key={m.month} value={m.month}>{m.label}</SelectItem>)}</SelectContent>
            </Select>
          )}
          {data && !ledger.isError && (
            <>
              <Button asChild variant="outline" className={SMALL}><a href={expensesCsvUrl(query)} download><DownloadIcon /> Download CSV</a></Button>
              <Button asChild className="pointer-coarse:h-11"><Link to="/expenses/new"><PlusIcon /> Add expense</Link></Button>
            </>
          )}
        </div>
      </div>
      <FilterBar
        params={params}
        change={change}
        clear={clear}
        search={{ label: 'Search expenses', placeholder: 'Search notes' }}
        picks={[
          { key: 'category', label: 'Category', all: 'All categories', options: categories },
          { key: 'paid_by', label: 'Paid by', all: 'Anyone', options: namedOptions(data?.people ?? []) },
        ]}
      />
      {ledger.isError ? (
        <ErrorState title="Could not load expenses" description={ledger.error.message}><Button onClick={() => void ledger.refetch()}>Try again</Button></ErrorState>
      ) : !data || (ledger.isPlaceholderData && data.results.length === 0) ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading expenses" /></div>
      ) : (
        <div aria-busy={ledger.isPlaceholderData} className={cn('grid gap-3 transition-opacity', ledger.isPlaceholderData && 'opacity-60')}>
          <Summary data={data} stale={ledger.isPlaceholderData || salaryAll.isPending} ask={setAsked} filters={{ category, q, words }} />
          {data.limited && <Alert>Showing the newest {data.results.length} of {data.count}. The totals cover all of them.</Alert>}
          {data.results.length === 0 ? (
            <EmptyState
              icon={<ReceiptIcon />}
              title={filtered ? 'No expenses match' : 'No expenses in this period'}
              description={filtered ? 'Try a different search or filter.' : 'Expenses you add will show here.'}
              action={filtered ? <Button variant="outline" onClick={clear}>Clear filters</Button> : undefined}
            />
          ) : (
            <ul aria-label="Expenses" className={cn(glass, 'divide-y overflow-hidden')}>
              {data.results.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="text-sm"><Link to={`/expenses/${e.id}`} className="font-semibold [overflow-wrap:anywhere] hover:underline pointer-coarse:inline-block pointer-coarse:py-2">{e.note || e.label}</Link></p>
                    <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground [overflow-wrap:anywhere]">
                      <span>{e.label}</span><span>{formatDate(e.date)}</span><span>{e.paid_by.name}</span>
                      {e.comment_count > 0 && <span>{e.comment_count} {e.comment_count === 1 ? 'comment' : 'comments'}</span>}
                    </p>
                  </div>
                  <ExpenseTags expense={e} />
                  <p className="ml-auto text-sm font-semibold tabular-nums">{formatMoney(e.amount)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <AlertDialog
        open={!!asked}
        onOpenChange={(open) => !open && setAsked(null)}
        title={asked?.mode === 'direct' ? `Mark all of ${asked.name}'s as paid back today?` : `Add all of ${asked?.name}'s to salary?`}
        description={asked?.description}
        confirmLabel={asked?.mode === 'direct' ? 'Mark paid back' : 'Add to salary'}
        onConfirm={confirm}
      />
    </div>
  )
}
