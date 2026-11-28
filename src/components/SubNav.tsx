import { useLayoutEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router'
import { useStretch } from '@/components/ui/motion-hooks'

/** The pages inside one area: befui's underline tabs as links, with its line sliding to the page being shown. */
export function SubNav({ label, links }: { label: string; links: { to: string; label: string }[] }) {
  const row = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()
  const { edge, style } = useStretch(row, (el) => el.querySelector<HTMLElement>(':scope > [aria-current="page"]'))
  // On a narrow screen the row scrolls: bring the current tab into view.
  useLayoutEffect(() => {
    const box = row.current?.parentElement
    const tab = row.current?.querySelector<HTMLElement>(':scope > [aria-current="page"]')
    if (box && tab) box.scrollLeft = tab.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2
  }, [pathname])
  return (
    <nav aria-label={label} className="mb-5 overflow-x-auto [scrollbar-width:none]">
      <div ref={row} className="relative flex w-max min-w-full gap-6 border-b">
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} end
            className="group inline-flex h-10 items-center border-b-2 border-transparent text-sm font-medium whitespace-nowrap text-muted-foreground outline-none transition-colors hover:text-foreground aria-[current=page]:text-foreground pointer-coarse:h-11">
            {/* The focus mark has room around the words; the tab itself stays as wide as they are, for the line. */}
            <span className="-mx-2 rounded-md px-2 py-1 group-focus-visible:ring-2 group-focus-visible:ring-ring">{link.label}</span>
          </NavLink>
        ))}
        {edge && <span aria-hidden className="pointer-events-none absolute bottom-0 h-0.5 rounded-full bg-primary motion-reduce:!transition-none" style={style} />}
      </div>
    </nav>
  )
}
