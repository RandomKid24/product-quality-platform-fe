import type { ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { isStatus } from '@/api/client'
import { useError, type ErrorDetail as Detail } from '@/api/errors'
import { useMeta } from '@/api/tickets'
import { AreaChart } from '@/components/ui/area-chart'
import { BarList } from '@/components/ui/bar-list'
import { Button } from '@/components/ui/button'
import { DescriptionList } from '@/components/ui/description-list'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { BugIcon, ChevronLeftIcon } from '@/components/ui/icons'
import { Skeleton, SkeletonText } from '@/components/ui/skeleton'
import { ErrorActions } from '@/errors/ErrorActions'
import { Flags } from '@/errors/flags'
import { Occurrences } from '@/errors/Occurrences'
import { formatDateTime, lastDays } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Priority, StatusBadge } from '@/tickets/badges'

const PANEL = cn(glass, 'min-w-0 p-4 nav:p-5')

function Section({ id, title, className, children }: { id: string; title: string; className?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={cn('grid content-start gap-3', className)}>
      <h2 id={id} className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  )
}

const Quiet = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>

/** The last 30 days as a chart, with the same numbers in a table for anyone who cannot use it. */
function Daily({ daily, loadedAt }: { daily: number[]; loadedAt: number }) {
  const days = lastDays(daily.length, loadedAt)
  const sum = daily.reduce((a, n) => a + n, 0)
  if (sum === 0) return <Quiet>Nothing in the last {daily.length} days.</Quiet>
  return (
    <>
      <AreaChart
        series={[{ name: 'Occurrences', data: daily }]}
        labels={days.map((day) => day.slice(0, -5))} // without the year
        smooth={false} // a curve would dip below zero between quiet and busy days
        format={(n) => (Number.isInteger(n) ? n.toLocaleString('en-IN') : '')} // there is no half a crash
      />
      <details>
        <summary className="min-h-8 cursor-pointer text-sm text-muted-foreground pointer-coarse:min-h-11">{sum.toLocaleString('en-IN')} in these {daily.length} days. Show each day</summary>
        <table aria-label="Occurrences per day" className="mt-2 w-full max-w-xs text-sm">
          <thead className="sr-only"><tr><th>Day</th><th>Occurrences</th></tr></thead>
          <tbody>
            {daily.map((n, i) => (
              <tr key={days[i]} className="border-b last:border-0">
                <td className="py-1">{days[i]}</td>
                <td className="py-1 text-right tabular-nums">{n.toLocaleString('en-IN')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  )
}

function Content({ data, loadedAt, back }: { data: Detail; loadedAt: number; back: string }) {
  const meta = useMeta().data
  const details = [
    { label: 'Product', value: data.product.name },
    { label: 'Times seen', value: data.occurrence_count.toLocaleString('en-IN') },
    { label: 'Users affected', value: data.affected_user_count.toLocaleString('en-IN') },
    { label: 'First seen', value: formatDateTime(data.first_seen) },
    { label: 'Last seen', value: formatDateTime(data.last_seen) },
    ...(data.first_version ? [{ label: 'First version', value: data.first_version }] : []),
    ...(data.regression_count ? [{ label: 'Came back', value: `${data.regression_count} ${data.regression_count === 1 ? 'time' : 'times'}` }] : []),
    { label: 'Fingerprint', value: <span className="font-mono text-xs break-all">{data.fingerprint}</span> },
  ]
  return (
    <>
      <header className="mb-6 grid gap-2">
        <p className="font-mono text-xs break-all text-muted-foreground">{data.error_type}</p>
        <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{data.title}</h1>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <Priority value={data.severity} options={meta?.error_severities} />
          <Flags error={data} />
        </p>
        <ErrorActions error={data} meta={meta} back={back} />
      </header>
      {/* On narrow screens the facts come before the long list of occurrences. */}
      <div className="grid items-start gap-3 min-[1100px]:grid-cols-[minmax(0,1fr)_18rem] min-[1100px]:grid-rows-[auto_1fr]">
        <Section id="chart" title={`Last ${data.daily.length} days`} className={PANEL}>
          <Daily daily={data.daily} loadedAt={loadedAt} />
        </Section>
        <Occurrences id={data.id} className="min-w-0 max-[1099px]:order-last" />
        <aside className={cn(PANEL, 'grid gap-6 min-[1100px]:col-start-2 min-[1100px]:row-span-2 min-[1100px]:row-start-1')}>
          <Section id="tickets" title="Linked tickets">
            {data.linked_tickets.length === 0 ? (
              <Quiet>No linked tickets.</Quiet>
            ) : (
              <ul className="grid gap-3">
                {data.linked_tickets.map((ticket) => (
                  <li key={ticket.id} className="grid justify-items-start gap-1 text-sm">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">{ticket.key}</span>
                      <StatusBadge value={ticket.status} options={meta?.ticket_statuses} />
                    </span>
                    <Link to={`/tickets/${ticket.id}`} className="font-medium break-words hover:underline pointer-coarse:inline-block pointer-coarse:py-2">{ticket.title}</Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          {data.by_version.length > 0 && (
            <Section id="versions" title="By version, last 30 days">
              <BarList items={data.by_version.map((v) => ({ label: v.version || 'No version', value: v.count }))} />
            </Section>
          )}
          <Section id="details" title="Details">
            <DescriptionList items={details} columns={1} className="sm:max-[1099px]:grid-cols-2" />
          </Section>
        </aside>
      </div>
    </>
  )
}

function One({ id, back }: { id: number; back: string }) {
  const error = useError(id)
  if (isStatus(error.error, 404)) return <Missing />
  if (error.data) return <Content data={error.data} loadedAt={error.dataUpdatedAt} back={back} />
  return error.isError ? (
    <ErrorState title="Could not load this error" description={error.error.message}>
      <Button onClick={() => void error.refetch()}>Try again</Button>
    </ErrorState>
  ) : (
    <div role="status" aria-label="Loading error" className="grid max-w-3xl gap-4">
      <Skeleton className="h-8 w-2/3" />
      <SkeletonText lines={6} />
    </div>
  )
}

const Missing = () => <EmptyState icon={<BugIcon />} title="Error not found" description="It does not exist, or you do not have access to it." />

export function ErrorDetail() {
  const { id = '' } = useParams()
  // The list the person came from, with its filters.
  const back = (useLocation().state as { back?: string } | null)?.back ?? '/errors'
  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2">
        <Link to={back}><ChevronLeftIcon /> Back to errors</Link>
      </Button>
      {/^\d{1,15}$/.test(id) ? <One key={id} id={Number(id)} back={back} /> : <Missing />}
    </div>
  )
}
