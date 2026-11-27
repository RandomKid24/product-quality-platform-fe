import type { ReactNode } from 'react'
import { glass } from '@/components/ui/floating-shell'
import { cn } from '@/lib/utils'

export function Card({ id, title, aside, children }: { id: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={cn(glass, 'grid min-w-0 content-start gap-3 p-4 nav:p-5')}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={id} className="text-base font-semibold">{title}</h2>
        {aside && <div className="text-sm text-muted-foreground">{aside}</div>}
      </div>
      {children}
    </section>
  )
}

/** A bar for a percent the server worked out. The words beside it carry the same fact. */
export function Meter({ percent, low }: { percent: number; low?: boolean }) {
  return (
    <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-secondary">
      <span className={cn('block h-full rounded-full', low ? 'bg-warning' : 'bg-primary')} style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
    </span>
  )
}

export const Quiet = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>
export const MORE = 'text-sm text-accent-foreground underline pointer-coarse:inline-block pointer-coarse:py-2'
