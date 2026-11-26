import { NavLink, Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { PlusIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

const TABS = [{ to: '/leads', label: 'Board' }, { to: '/leads/website', label: 'Website submissions' }]

export function LeadsHeader() {
  return (
    <div className="mb-4 grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
        <Button asChild className="ml-auto"><Link to="/leads/new"><PlusIcon /> Add lead</Link></Button>
      </div>
      <nav aria-label="Lead views" className="flex gap-1 border-b">
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end
            className={({ isActive }) => cn('-mb-px border-b-2 px-3 py-2 text-sm font-medium pointer-coarse:min-h-11', isActive ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}>
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
