import { useState, type ReactNode } from 'react'
import { Outlet } from 'react-router'
import { Button } from '@/components/ui/button'
import { Drawer } from '@/components/ui/drawer'
import { ChevronsLeftIcon, ChevronsRightIcon, MenuIcon } from '@/components/ui/icons'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { cn } from '@/lib/utils'
import { SidebarNav } from './Sidebar'

/** `company` and `user` fill the top bar once the session endpoint says what they are. */
export function AppShell({ company, user, children }: { company?: ReactNode; user?: ReactNode; children?: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const CollapseIcon = collapsed ? ChevronsRightIcon : ChevronsLeftIcon

  return (
    <div className="flex h-dvh overflow-hidden">
      <a href="#content" className="sr-only z-50 rounded-md bg-card p-3 text-sm font-medium focus:not-sr-only focus:absolute focus:top-2 focus:left-2">
        Skip to content
      </a>

      <aside className={cn('hidden shrink-0 flex-col gap-4 border-r bg-card p-3 nav:flex', collapsed ? 'w-16' : 'w-68')}>
        <p className={cn('px-3 pt-2 text-base font-semibold', collapsed && 'sr-only')}>PQ Platform</p>
        <div className="min-h-0 flex-1 overflow-y-auto p-1">
          <SidebarNav collapsed={collapsed} />
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          className="self-end"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
        >
          <CollapseIcon />
        </Button>
      </aside>

      <Drawer side="left" title="PQ Platform" open={menuOpen} onOpenChange={setMenuOpen}>
        <div className="p-1">
          <SidebarNav onNavigate={() => setMenuOpen(false)} />
        </div>
      </Drawer>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-14 shrink-0 items-center gap-2 border-b bg-card px-4 pt-[env(safe-area-inset-top)] nav:px-6">
          <Button variant="ghost" size="icon-sm" className="nav:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <MenuIcon />
          </Button>
          <div className="min-w-0 truncate text-sm font-medium">{company}</div>
          <div className="ml-auto flex min-w-0 items-center gap-2">
            <ThemeToggle />
            {user ? <div className="min-w-0 truncate text-sm">{user}</div> : null}
          </div>
        </header>
        <main id="content" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto p-4 nav:p-6 min-[1280px]:p-10">
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  )
}
