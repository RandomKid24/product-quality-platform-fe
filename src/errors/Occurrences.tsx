import { useOccurrences, type Occurrence } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { glass } from '@/components/ui/floating-shell'
import { ChevronRightIcon, HistoryIcon } from '@/components/ui/icons'
import { SkeletonText } from '@/components/ui/skeleton'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

// Everything here comes from a reported crash, so it is shown as text only: never HTML, and the page address is not a link.
function One({ item, open }: { item: Occurrence; open: boolean }) {
  const where = [item.environment, item.version && `version ${item.version}`].filter(Boolean).join(', ')
  const facts = [
    ['User', item.user_ref], ['Page', item.page_url], ['Device', item.device], ['System', item.os], ['Browser', item.browser],
  ].filter(([, value]) => value)
  return (
    <li>
      <details open={open} className="group">
        <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 p-3 text-sm [&::-webkit-details-marker]:hidden">
          <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" />
          <time dateTime={item.created_at} className="font-medium">{formatDateTime(item.created_at)}</time>
          <span className="text-muted-foreground">{where}</span>
        </summary>
        <div className="grid gap-3 px-3 pb-3">
          {facts.length > 0 && (
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
              {facts.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="break-all">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {item.stacktrace ? (
            <pre tabIndex={0} aria-label="Stack trace" className="max-h-80 overflow-auto rounded-lg border bg-muted p-3 font-mono text-xs leading-relaxed">{item.stacktrace}</pre>
          ) : (
            <p className="text-sm text-muted-foreground">No stack trace was sent.</p>
          )}
        </div>
      </details>
    </li>
  )
}

export function Occurrences({ id, className }: { id: number; className?: string }) {
  const query = useOccurrences(id)
  // A new crash while paging pushes rows down a page, so the same one can arrive twice.
  const all = query.data && [...new Map(query.data.pages.flatMap((p) => p.results).map((o) => [o.id, o])).values()]
  const count = query.data?.pages[0]?.count
  return (
    <section aria-labelledby="occurrences" className={cn(glass, 'grid content-start gap-3 p-4 nav:p-5', className)}>
      <h2 id="occurrences" className="text-base font-semibold">{count ? `Occurrences (${count})` : 'Occurrences'}</h2>
      {!all ? (
        query.isError ? null : <div role="status" aria-label="Loading occurrences"><SkeletonText /></div>
      ) : all.length === 0 ? (
        <p className="text-sm text-muted-foreground">No occurrences are stored for this error.</p>
      ) : (
        <ol className="divide-y rounded-lg border bg-card">
          {all.map((item, i) => <One key={item.id} item={item} open={i === 0} />)}
        </ol>
      )}
      {query.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
          {query.error.message}
          <Button variant="outline" size="sm" onClick={() => void (all ? query.fetchNextPage() : query.refetch())}>Try again</Button>
        </div>
      )}
      {query.hasNextPage && !query.isError && (
        <Button variant="outline" className="justify-self-start" loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
          {!query.isFetchingNextPage && <HistoryIcon />} Show older occurrences
        </Button>
      )}
    </section>
  )
}
