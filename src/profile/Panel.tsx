import type { ReactNode, Ref } from 'react'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { RefreshIcon } from '@/components/ui/icons'
import { SkeletonText } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export function Panel({ id, title, hint, headingRef, children }: { id: string; title: string; hint?: string; headingRef?: Ref<HTMLHeadingElement>; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={cn(glass, 'grid min-w-0 content-start gap-4 p-4 nav:p-5')}>
      <div className="grid gap-1">
        <h2 id={id} ref={headingRef} tabIndex={-1} className="text-base font-semibold">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

/** The loading and error states of one panel. Children get the data once it is there. */
export function Loaded<T>({ query, what, children }: {
  query: { data: T | undefined; error: Error | null; refetch: () => unknown }
  what: string
  children: (data: T) => ReactNode
}) {
  if (query.data !== undefined) return children(query.data)
  if (query.error) {
    return (
      <ErrorState title={`Could not load ${what}`} description={query.error.message}>
        <Button onClick={() => void query.refetch()}><RefreshIcon /> Try again</Button>
      </ErrorState>
    )
  }
  return <div role="status" aria-label={`Loading ${what}`}><SkeletonText lines={4} /></div>
}
