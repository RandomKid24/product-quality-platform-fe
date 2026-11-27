import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { isStatus } from '@/api/client'
import { useProduct, type ProductDetail as Product } from '@/api/products'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { BoxIcon, ChevronLeftIcon } from '@/components/ui/icons'
import { SkeletonText } from '@/components/ui/skeleton'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Counts } from '@/products/Counts'
import { Health } from '@/products/Health'

const PANEL = cn(glass, 'min-w-0 p-4 nav:p-5')
const MILESTONE: Record<string, string> = { upcoming: 'Upcoming', in_progress: 'In progress', completed: 'Completed', overdue: 'Overdue' }
const sentence = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

const Part = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section aria-labelledby={id} className={PANEL}>
    <h2 id={id} className="mb-2 text-base font-semibold">{title}</h2>
    {children}
  </section>
)

function Page({ product: p }: { product: Product }) {
  return (
    <div className="grid gap-3">
      <header className={cn(PANEL, 'grid gap-3')}>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{p.name}</h1>
          <span className="font-mono text-sm text-muted-foreground">{p.key}</span>
          <Health value={p.health} />
        </div>
        {p.description && <p className="text-sm whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">{p.description}</p>}
        <Counts product={p} />
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {p.lead && <Fact label="Lead">{p.lead.name}</Fact>}
          <Fact label="Default environment">{sentence(p.default_environment)}</Fact>
          {p.start_date && <Fact label="Start date">{formatDate(p.start_date)}</Fact>}
          {p.end_date && <Fact label="End date">{formatDate(p.end_date)}</Fact>}
          <Fact label="Average survey score">{p.avg_score === null ? 'No scores yet' : p.avg_score.toFixed(1)}</Fact>
          <Fact label="Surveys">{p.survey_count}</Fact>
          <Fact label="Automation rules">{p.rule_count}</Fact>
        </dl>
      </header>
      <div className="grid items-start gap-3 md:grid-cols-2">
        <Part id="releases" title="Releases">
          {p.versions.length === 0 ? <p className="text-sm text-muted-foreground">No releases yet.</p> : (
            <ul className="divide-y">
              {p.versions.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="font-mono [overflow-wrap:anywhere]">{v.version}</span>
                    {v.is_current && <Badge className="rounded-sm border-success/30! bg-card text-xs text-success">Current</Badge>}
                  </span>
                  <span className="text-xs text-muted-foreground">{v.released_at ? `Released ${formatDate(v.released_at)}` : 'Not released yet'}</span>
                </li>
              ))}
            </ul>
          )}
        </Part>
        <Part id="milestones" title="Milestones">
          {p.milestones.length === 0 ? <p className="text-sm text-muted-foreground">No milestones yet.</p> : (
            <ul className="divide-y">
              {p.milestones.map((m) => (
                <li key={m.id} className="grid gap-0.5 py-2">
                  <span className="text-sm font-medium [overflow-wrap:anywhere]">{m.name}</span>
                  {m.description && <span className="text-xs whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">{m.description}</span>}
                  <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    <span className={cn(m.status === 'overdue' && 'font-semibold text-destructive')}>{MILESTONE[m.status] ?? m.status}</span>
                    <span>Due {formatDate(m.target_date)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Part>
      </div>
    </div>
  )
}

const Missing = () => <EmptyState icon={<BoxIcon />} title="Product not found" description="It does not exist, or you do not have access to it." />

function One({ id }: { id: number }) {
  const product = useProduct(id)
  if (isStatus(product.error, 404)) return <Missing />
  if (product.data) return <Page product={product.data} />
  return product.isError ? (
    <ErrorState title="Could not load this product" description={product.error.message}>
      <Button onClick={() => void product.refetch()}>Try again</Button>
    </ErrorState>
  ) : (
    <div role="status" aria-label="Loading product"><SkeletonText lines={6} /></div>
  )
}

export function ProductDetail() {
  const { id = '' } = useParams()
  return (
    <div className="mx-auto max-w-5xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to="/products"><ChevronLeftIcon /> Back to products</Link></Button>
      {/^\d{1,15}$/.test(id) ? <One key={id} id={Number(id)} /> : <Missing />}
    </div>
  )
}
