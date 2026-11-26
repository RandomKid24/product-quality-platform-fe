'use client';

// From befui's floating-shell. Changed for this app: menu items are router links (not buttons), the top row takes
// our company switcher and user menu, the page scrolls inside the frame, and the search and top-bar layout are left out.
import * as React from 'react';
import { Link } from 'react-router';
import { Button } from './button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from './dialog';
import { MenuIcon, PanelLeftIcon } from './icons';
import { ThemeToggle } from './theme-toggle';
import { cn } from '@/lib/utils';

export interface FloatingNavItem { to: string; label: string; icon: React.ReactNode }

/** The see-through panel used by the shell; use it for the cards inside so they match. */
export const glass = 'rounded-2xl border border-foreground/10 bg-card/55 shadow-lg backdrop-blur-2xl backdrop-saturate-150';

// A narrow screen is covered by the glows, so they are weaker there to keep text readable.
const BACKDROP = ([['38rem 30rem at 8% 4%', '--primary', 42], ['34rem 28rem at 78% 0%', '--info', 28], ['44rem 34rem at 100% 78%', '--primary', 34], ['32rem 26rem at 30% 100%', '--success', 20], ['26rem 22rem at 52% 46%', '--info', 14]] as const)
  .map(([at, token, amount]) => `radial-gradient(${at}, color-mix(in srgb, var(${token}) calc(${amount}% * var(--glow, 1)), transparent), transparent 72%)`)
  .join(', ');

/** Menu with one highlight that stretches up or down to the current page. */
function SideMenu({ items, current, collapsed, onNavigate }: { items: FloatingNavItem[]; current?: string; collapsed?: boolean; onNavigate?: () => void }) {
  const box = React.useRef<HTMLDivElement>(null);
  const [mark, setMark] = React.useState<{ top: number; bottom: number; down: boolean } | null>(null);
  React.useLayoutEffect(() => {
    const root = box.current;
    if (!root) return;
    const measure = () => {
      // offsets are from `root`, the only positioned ancestor of the items
      const el = root.querySelector<HTMLElement>('[aria-current="page"]')?.parentElement;
      if (!el) return setMark(null);
      const top = el.offsetTop;
      const bottom = root.offsetHeight - top - el.offsetHeight;
      setMark((was) => (was && was.top === top && was.bottom === bottom ? was : { top, bottom, down: !was || top >= was.top }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [current, items, collapsed]);
  return (
    <div ref={box} className="relative">
      {mark && <span aria-hidden className="absolute inset-x-0 rounded-xl bg-primary shadow-sm motion-reduce:!transition-none" style={{ top: mark.top, bottom: mark.bottom, transition: `top ${mark.down ? 'var(--dur-medium)' : 'var(--dur-base)'} var(--ease-out), bottom ${mark.down ? 'var(--dur-base)' : 'var(--dur-medium)'} var(--ease-out)` }} />}
      <ul className="grid gap-1">
        {items.map((it) => (
          <li key={it.to}>
            <Link to={it.to} onClick={onNavigate} title={collapsed ? it.label : undefined} aria-current={it.to === current ? 'page' : undefined} className={cn('relative flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-11 [&_svg]:size-4 [&_svg]:shrink-0', collapsed && 'justify-center px-0', it.to === current ? 'text-primary-foreground' : 'text-muted-foreground hover:bg-foreground/5 hover:text-foreground')}>
              {it.icon}
              <span className={cn('truncate', collapsed && 'sr-only')}>{it.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface FloatingShellProps {
  brand: { name: string; mark: React.ReactNode };
  items: FloatingNavItem[];
  /** `to` of the item for the page being shown. */
  current?: string;
  /** Left and right of the top row. The theme toggle sits before `actions`. */
  lead?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

/** The menu floats over a soft coloured backdrop. The sidebar folds to icons, and becomes a drawer on phones. */
export function FloatingShell({ brand, items, current, lead, actions, children }: FloatingShellProps) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [drawer, setDrawer] = React.useState(false);
  const brandBlock = (small?: boolean) => (
    <div className="flex min-w-0 items-center gap-2.5">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground [&_svg]:size-4">{brand.mark}</span>
      <span className={cn('truncate text-sm font-semibold', small && 'sr-only')}>{brand.name}</span>
    </div>
  );
  return (
    <div className="flex h-dvh gap-3 overflow-hidden bg-background p-2 text-foreground [--glow:0.18] nav:p-3 nav:[--glow:1]" style={{ backgroundImage: BACKDROP }}>
      <a href="#content" className="sr-only z-50 rounded-md bg-card p-3 text-sm font-medium focus:not-sr-only focus:absolute focus:top-2 focus:left-2">
        Skip to content
      </a>

      <aside className={cn(glass, 'hidden shrink-0 flex-col gap-4 overflow-y-auto p-3 transition-[width] motion-reduce:transition-none nav:flex', collapsed ? 'w-16' : 'w-60')}>
        <div className={cn('flex items-center justify-between gap-2', collapsed && 'flex-col')}>
          {brandBlock(collapsed)}
          <Button variant="ghost" size="icon-sm" aria-label={collapsed ? 'Expand menu' : 'Collapse menu'} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}><PanelLeftIcon /></Button>
        </div>
        <nav aria-label="Main"><SideMenu items={items} current={current} collapsed={collapsed} /></nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-2 nav:gap-3">
        <header className={cn(glass, 'z-10 flex min-h-14 shrink-0 items-center gap-2 px-3 pt-[env(safe-area-inset-top)] nav:px-4')}>
          <Sheet open={drawer} onOpenChange={setDrawer}>
            <SheetTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="Open menu" className="nav:hidden"><MenuIcon /></Button></SheetTrigger>
            <SheetContent side="left" className="max-w-72 overflow-y-auto p-4" aria-describedby={undefined}>
              <SheetTitle className="sr-only">{brand.name} menu</SheetTitle>
              <div className="grid content-start gap-4">
                {brandBlock()}
                <nav aria-label="Main"><SideMenu items={items} current={current} onNavigate={() => setDrawer(false)} /></nav>
              </div>
            </SheetContent>
          </Sheet>
          <div className="min-w-0">{lead}</div>
          <div className="ml-auto flex min-w-0 items-center gap-2"><ThemeToggle />{actions}</div>
        </header>
        <main id="content" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto rounded-2xl p-2 outline-none nav:p-3 min-[1280px]:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
