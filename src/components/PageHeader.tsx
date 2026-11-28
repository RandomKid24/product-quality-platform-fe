import type { ReactNode, Ref } from 'react'

/** The top of a list page: its icon, name, a line about what is on it, and its main actions on the right.
 *  `inside` is for a list shown as a tab of another page: a smaller heading and no icon. */
export function PageHeader({ icon, title, note, inside, headingRef, className = 'mb-4', children }: {
  icon: ReactNode; title: string; note?: ReactNode; inside?: boolean; headingRef?: Ref<HTMLHeadingElement>; className?: string; children?: ReactNode
}) {
  const Title = inside ? 'h2' : 'h1'
  return (
    <header className={`${className} flex flex-wrap items-center gap-3`}>
      {!inside && <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary [&_svg]:size-5">{icon}</span>}
      <div className="mr-auto min-w-0">
        <Title ref={headingRef} tabIndex={headingRef ? -1 : undefined} className={inside ? 'text-lg font-semibold outline-none' : 'text-2xl leading-tight font-semibold tracking-tight outline-none'}>{title}</Title>
        {note !== undefined && <p aria-live="polite" className="text-sm text-muted-foreground empty:hidden">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  )
}
