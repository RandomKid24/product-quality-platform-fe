import { Link } from 'react-router'
import { PRODUCT_FILTER_KEYS, PRODUCT_PARAMS, useProducts, type ProductList } from '@/api/products'
import { listQuery, type Option } from '@/api/tickets'
import { FilterBar } from '@/components/FilterBar'
import { ListPager, LoadingRows } from '@/components/list'
import { Button } from '@/components/ui/button'
import { Sparkline } from '@/components/ui/charts'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { BoxIcon, PlusIcon } from '@/components/ui/icons'
import { useListFilters } from '@/lib/useListFilters'
import { useCan } from '@/api/session'
import { cn } from '@/lib/utils'
import { Counts } from '@/products/Counts'
import { Health } from '@/products/Health'

const SORTS: Option[] = [
  { value: 'name', label: 'Name, A to Z' },
  { value: '-name', label: 'Name, Z to A' },
  { value: '-created', label: 'Newest first' },
  { value: 'created', label: 'Oldest first' },
  { value: '-versions', label: 'Most releases' },
  { value: 'versions', label: 'Fewest releases' },
]

function Summary({ summary }: { summary: ProductList['summary'] }) {
  const tiles = [
    ['Products', summary.products], ['Open errors', summary.open_errors],
    ['Open tickets', summary.open_tickets], ['Need attention', summary.attention],
  ] as const
  return (
    <dl className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
      {tiles.map(([label, value]) => (
        <div key={label} className="rounded-lg border bg-card p-3">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Products() {
  const { params, change, clear } = useListFilters(PRODUCT_FILTER_KEYS)
  const products = useProducts(listQuery(params, PRODUCT_PARAMS))
  const data = products.data
  const filtered = !!params.get('q')
  const add = useCan('manage_products') ? <Button asChild className="pointer-coarse:h-11"><Link to="/products/new"><PlusIcon /> New product</Link></Button> : undefined
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
        <p aria-live="polite" className="text-sm text-muted-foreground">{data && `${data.count} ${data.count === 1 ? 'product' : 'products'}`}</p>
        {add && <div className="ml-auto">{add}</div>}
      </div>
      {data && <Summary summary={data.summary} />}
      <FilterBar params={params} change={change} clear={clear} search={{ label: 'Search products', placeholder: 'Search name' }} picks={[]} sorts={SORTS} defaultSort="name" />
      {products.isError ? (
        <ErrorState title="Could not load products" description={products.error.message}>
          <Button onClick={() => void products.refetch()}>Try again</Button>
        </ErrorState>
      ) : !data || (products.isPlaceholderData && data.results.length === 0) ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading products" /></div>
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={<BoxIcon />}
          title={filtered ? 'No products match' : 'No products yet'}
          description={filtered ? 'Try a different search.' : 'Products you have access to will show here.'}
          action={filtered ? <Button variant="outline" onClick={clear}>Clear search</Button> : add}
        />
      ) : (
        <>
          <ul aria-busy={products.isPlaceholderData} className={cn(glass, 'divide-y overflow-hidden transition-opacity', products.isPlaceholderData && 'opacity-60')}>
            {data.results.map((p) => (
              <li key={p.id} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
                <div className="grid min-w-0 gap-1.5">
                  <p className="flex flex-wrap items-center gap-2">
                    <Link to={`/products/${p.id}`} className="text-base font-semibold [overflow-wrap:anywhere] hover:underline pointer-coarse:inline-block pointer-coarse:py-1">{p.name}</Link>
                    <span className="font-mono text-xs text-muted-foreground">{p.key}</span>
                    <Health value={p.health} />
                  </p>
                  {p.description && <p className="line-clamp-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">{p.description}</p>}
                  <Counts product={p} />
                  <p className="text-xs text-muted-foreground">{p.version_count} {p.version_count === 1 ? 'release' : 'releases'}</p>
                </div>
                <div className="self-center">
                  <span role="img" aria-label={`${p.errors_this_week} errors in the last 7 days`} className="block h-8">
                    <Sparkline data={p.daily_errors} fill={false} />
                  </span>
                  <p aria-hidden className="mt-1 text-right text-xs text-muted-foreground">{p.errors_this_week} errors in 7 days</p>
                </div>
              </li>
            ))}
          </ul>
          <ListPager params={params} change={change} data={data} noun="Products" />
        </>
      )}
    </div>
  )
}
