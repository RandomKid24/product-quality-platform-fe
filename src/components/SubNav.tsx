import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { StretchNav } from '@/components/ui/stretch-nav'

/** The pages inside one area, on befui's stretch nav. */
export function SubNav({ label, links }: { label: string; links: { to: string; label: string }[] }) {
  const box = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  // On a narrow screen the row scrolls: bring the current page into view.
  useLayoutEffect(() => {
    const row = box.current?.querySelector('nav')
    const current = row?.querySelector<HTMLElement>('[aria-current="page"]')?.parentElement
    if (row && current) row.scrollLeft = current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2
  }, [pathname])
  return (
    <div ref={box} className="mb-5">
      <StretchNav label={label} className="w-fit pointer-coarse:[&_button]:h-11" items={links.map((l) => ({ id: l.to, label: l.label }))}
        value={pathname} onChange={(to) => void navigate(to)} />
    </div>
  )
}
