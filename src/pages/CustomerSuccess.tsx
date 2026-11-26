import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useHub, type Hub } from '@/api/surveys'
import { LoadingRows } from '@/components/list'
import { CopyField } from '@/components/CopyField'
import { Button } from '@/components/ui/button'
import { Sparkline } from '@/components/ui/charts'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { HeartPulseIcon } from '@/components/ui/icons'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Stat } from '@/surveys/Stat'
import { answerCount } from '@/surveys/words'

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={cn(glass, 'grid min-w-0 content-start gap-3 p-4 nav:p-5')}>
      <h2 id={id} className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  )
}

const Quiet = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>

function Content({ data }: { data: Hub }) {
  return (
    <div className="grid gap-3">
      <dl className="flex flex-wrap gap-3">
        <Stat label="Answers" value={data.total_responses.toLocaleString('en-IN')} />
        {data.average !== null && <Stat label="Average score" value={String(data.average)} hint="Across all survey types" />}
        <Stat label="Active surveys" value={String(data.active_surveys.length)} />
      </dl>
      <Section id="by-product" title="By product">
        {/* Tighter cells on a phone, so all four columns fit at 360px. */}
        <Table className="max-sm:[&_td]:px-1.5 max-sm:[&_th]:px-1.5 max-sm:[&_th]:text-[10px] max-sm:[&_th]:tracking-normal">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-full">Product</TableHead>
              <TableHead className="text-right">Surveys</TableHead>
              <TableHead className="text-right">Answers</TableHead>
              <TableHead className="text-right">Average</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.products.map((p) => (
              <TableRow key={p.product.id}>
                <TableCell className="break-words">{p.product.name}</TableCell>
                <TableCell className="text-right tabular-nums">{p.survey_count}</TableCell>
                <TableCell className="text-right tabular-nums">{p.response_count}</TableCell>
                <TableCell className="text-right tabular-nums sm:whitespace-nowrap">{p.average ?? <span className="text-muted-foreground">No answers</span>}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
      <Section id="active" title="Active surveys">
        {data.active_surveys.length === 0 ? (
          <Quiet>No surveys are active.</Quiet>
        ) : (
          <ul className="divide-y">
            {data.active_surveys.map((s) => (
              <li key={s.id} className="grid gap-2 py-3">
                <div>
                  <Link to={`/surveys/${s.id}`} className="text-sm font-medium [overflow-wrap:anywhere] hover:underline pointer-coarse:inline-block pointer-coarse:py-2">{s.name}</Link>
                  <p className="text-xs text-muted-foreground">{s.product.name}, {answerCount(s.response_count)}</p>
                </div>
                {s.public_url && <CopyField label="Share link" value={s.public_url} about={`for ${s.name}, ${s.product.name}`} />}
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section id="sentiment" title="Sentiment">
        <Quiet>From -1 (unhappy) to 1 (happy).</Quiet>
        {data.sentiment.length === 0 ? (
          <Quiet>No sentiment records yet.</Quiet>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {data.sentiment.map(({ product, records }) => {
              const latest = records[0]
              const oldestFirst = records.map((r) => r.score).reverse()
              return (
                <li key={product.id} className="grid gap-2 rounded-lg border bg-card p-3">
                  <h3 className="text-sm font-semibold [overflow-wrap:anywhere]">{product.name}</h3>
                  {latest && <p className="text-sm">Latest {latest.score} on {formatDate(latest.date)}, from {latest.source}</p>}
                  {oldestFirst.length > 1 && (
                    <span role="img" aria-label={`${product.name}: last ${oldestFirst.length} records, oldest first: ${oldestFirst.join(', ')}`} className="block h-10">
                      <Sparkline data={oldestFirst} fill={false} />
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Section>
    </div>
  )
}

export function CustomerSuccess() {
  const hub = useHub()
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Customer success</h1>
      {hub.isError ? (
        <ErrorState title="Could not load customer success" description={hub.error.message}>
          <Button onClick={() => void hub.refetch()}>Try again</Button>
        </ErrorState>
      ) : !hub.data ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading customer success" /></div>
      ) : hub.data.products.length === 0 ? (
        <EmptyState icon={<HeartPulseIcon />} title="Nothing to show yet" description="This shows survey results for the products you can open." />
      ) : (
        <Content data={hub.data} />
      )}
    </div>
  )
}
