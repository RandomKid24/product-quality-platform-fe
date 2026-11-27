import { NavLink } from 'react-router'
import { Button } from '@/components/ui/button'

/** The pages inside one area, as a row of links. */
export function SubNav({ label, links }: { label: string; links: { to: string; label: string }[] }) {
  return (
    <nav aria-label={label} className="mb-4 flex flex-wrap gap-1">
      {links.map((link) => (
        <Button key={link.to} asChild variant="ghost" size="sm" className="pointer-coarse:h-11 aria-[current=page]:bg-card aria-[current=page]:shadow-sm">
          <NavLink to={link.to} end>{link.label}</NavLink>
        </Button>
      ))}
    </nav>
  )
}
