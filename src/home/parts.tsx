import type { ReactNode } from 'react'
import { glass } from '@/components/ui/floating-shell'
import { cn } from '@/lib/utils'

export function Card({ id, title, icon, aside, className, children }: { id: string; title: string; icon?: ReactNode; aside?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={cn(glass, 'flex min-w-0 flex-col gap-3 p-4 nav:p-5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={id} className="flex items-center gap-2 text-base font-semibold">
          {icon && <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary [&_svg]:size-4">{icon}</span>}
          {title}
        </h2>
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
