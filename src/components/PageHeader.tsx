import type { ReactNode, Ref } from 'react'
import { cn } from '@/lib/utils'

/** The top of a page: its name, a line about what is on it, and its main actions on the same row.
 *  `inside` is for a list shown as a tab of another page: a smaller heading. */
export function PageHeader({ title, note, inside, headingRef, className = 'mb-4', children }: {
  title: string; note?: ReactNode; inside?: boolean; headingRef?: Ref<HTMLHeadingElement>; className?: string; children?: ReactNode
}) {
  const Title = inside ? 'h2' : 'h1'
  return (
    <header className={cn('flex min-h-10 flex-wrap items-center gap-x-4 gap-y-2', className)}>
      <div className="mr-auto flex min-w-0 flex-wrap items-baseline gap-x-3">
        <Title ref={headingRef} tabIndex={headingRef ? -1 : undefined} className={cn('outline-none', inside ? 'text-lg font-semibold' : 'text-2xl leading-tight font-semibold tracking-tight')}>{title}</Title>
        {note !== undefined && <p aria-live="polite" className="text-sm text-muted-foreground empty:hidden">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  )
}
