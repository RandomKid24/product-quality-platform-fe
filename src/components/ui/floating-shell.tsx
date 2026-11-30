'use client';

// From befui's floating-shell. Changed for this app: menu items are router links (not buttons) in titled, foldable
// groups, the top row takes our company switcher and user menu and sits straight on the page, there is no coloured
// backdrop (the user's choice), the page scrolls inside the frame, and the search and top-bar layout are left out.
import * as React from 'react';
import { Link } from 'react-router';
import { Button } from './button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from './dialog';
import { ChevronDownIcon, MenuIcon, PanelLeftIcon } from './icons';
import { Tooltip } from './tooltip';
import { ThemeToggle } from './theme-toggle';
import { cn } from '@/lib/utils';

export interface FloatingNavBadge { count: number; /** Said after the number: "3 unread". */ word: string }
export interface FloatingNavItem { to: string; label: string; icon: React.ReactNode; badge?: FloatingNavBadge }
export interface FloatingNavGroup { label: string; icon: React.ReactNode; items: FloatingNavItem[] }
export interface FloatingNavSection { title: string; entries: (FloatingNavItem | FloatingNavGroup)[] }

/** The panel for the menu and for the cards inside, so they match. */
export const glass = 'rounded-2xl border bg-card shadow-sm';

const ROW = 'relative flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-11 [&_svg]:size-4 [&_svg]:shrink-0';
const IDLE = 'text-muted-foreground hover:bg-foreground/5 hover:text-foreground';

function Count({ badge, collapsed, current }: { badge?: FloatingNavBadge; collapsed?: boolean; current?: boolean }) {
  if (!badge?.count) return null
  return (
    <>
      {collapsed
        ? <span aria-hidden className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-card" />
        : <span aria-hidden className={cn('ml-auto min-w-5 rounded-full px-1.5 text-center text-xs leading-5 font-semibold tabular-nums', current ? 'bg-primary-foreground text-primary' : 'bg-primary-soft text-primary')}>{badge.count > 99 ? '99+' : badge.count}</span>}
      <span className="sr-only">, {badge.count} {badge.word}</span>
    </>
  );
}

function Item({ item, current, collapsed, nested, onNavigate }: { item: FloatingNavItem; current?: string; collapsed?: boolean; nested?: boolean; onNavigate?: () => void }) {
  const link = (
      <Link to={item.to} onClick={onNavigate} aria-current={item.to === current ? 'page' : undefined} className={cn(ROW, nested && 'pl-9', collapsed && 'justify-center px-0', item.to === current ? 'text-primary-foreground' : IDLE)}>
        {item.icon}
        <span className={cn('truncate', collapsed && 'sr-only')}>{item.label}</span>
        <Count badge={item.badge} collapsed={collapsed} current={item.to === current} />
      </Link>
  );
  // Folded, only the icon shows, so the name comes up beside it.
  return <li>{collapsed ? <Tooltip content={item.label} side="right">{link}</Tooltip> : link}</li>;
}

/** Menu with one highlight that stretches up or down to the current page. */
function SideMenu({ sections, current, collapsed, onNavigate }: { sections: FloatingNavSection[]; current?: string; collapsed?: boolean; onNavigate?: () => void }) {
  const box = React.useRef<HTMLDivElement>(null);
  // What the person opened or closed. A group nobody touched is open while it holds the current page.
  const [chosen, setChosen] = React.useState<Record<string, boolean>>({});
  const id = React.useId();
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
  }, [current, sections, collapsed, chosen]);
  return (
    <div ref={box} className="relative">
      {mark && <span aria-hidden className="absolute inset-x-0 rounded-xl bg-primary shadow-sm motion-reduce:!transition-none" style={{ top: mark.top, bottom: mark.bottom, transition: `top ${mark.down ? 'var(--dur-medium)' : 'var(--dur-base)'} var(--ease-out), bottom ${mark.down ? 'var(--dur-base)' : 'var(--dur-medium)'} var(--ease-out)` }} />}
      <div className="grid gap-4">
        {sections.map((section) => (
          <div key={section.title} className="grid gap-1">
            <p className={cn('px-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase', collapsed && 'sr-only')}>{section.title}</p>
            <ul className="grid gap-1">
              {section.entries.map((entry) => {
                if (!('items' in entry)) return <Item key={entry.to} item={entry} current={current} collapsed={collapsed} onNavigate={onNavigate} />;
                // Folded to icons there is no room for groups, so every page shows.
                if (collapsed) return entry.items.map((item) => <Item key={item.to} item={item} current={current} collapsed onNavigate={onNavigate} />);
                const holds = entry.items.some((item) => item.to === current);
                const open = chosen[entry.label] ?? holds;
                const list = `${id}-${entry.label.replaceAll(' ', '-')}`;
                return (
                  <li key={entry.label}>
                    <button type="button" aria-expanded={open} aria-controls={open ? list : undefined} onClick={() => setChosen({ ...chosen, [entry.label]: !open })} className={cn(ROW, holds && !open ? 'bg-primary-soft text-primary' : IDLE)}>
                      {entry.icon}
                      <span className="truncate">{entry.label}</span>
                      {/* A closed group still says that something inside is waiting. */}
                      {!open && entry.items.some((item) => item.badge?.count) && <span className="size-2 shrink-0 rounded-full bg-primary"><span className="sr-only">, something new inside</span></span>}
                      <ChevronDownIcon className={cn('ml-auto transition-transform motion-reduce:transition-none', open && 'rotate-180')} />
                    </button>
                    {open && (
                      <ul id={list} className="mt-1 grid gap-1">
                        {entry.items.map((item) => <Item key={item.to} item={item} current={current} nested onNavigate={onNavigate} />)}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface FloatingShellProps {
  brand: { name: string; mark: React.ReactNode };
  sections: FloatingNavSection[];
  /** `to` of the item for the page being shown. */
  current?: string;
  /** Left, middle and right of the top row. The theme toggle sits before `actions`. */
  lead?: React.ReactNode;
  search?: React.ReactNode;
  actions?: React.ReactNode;
  /** The bottom of the menu. `small` when the sidebar is folded. `leaveMenu` shuts the phone drawer first,
   *  then runs `then` once focus is back on the menu button, so a dialog opened there can return to it. */
  footer?: (state: { small: boolean; leaveMenu: (then: () => void) => void }) => React.ReactNode;
  children: React.ReactNode;
}

/** The menu floats beside the page. The sidebar folds to icons, and becomes a drawer on phones. */
export function FloatingShell({ brand, sections, current, lead, search, actions, footer, children }: FloatingShellProps) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [drawer, setDrawer] = React.useState(false);
  const afterDrawer = React.useRef<(() => void) | null>(null);
  const brandBlock = (small?: boolean) => (
    <div className="flex min-w-0 items-center gap-2.5">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground [&_svg]:size-4">{brand.mark}</span>
      <span className={cn('truncate text-sm font-semibold', small && 'sr-only')}>{brand.name}</span>
    </div>
  );
  return (
    <div className="flex h-dvh gap-3 overflow-hidden bg-background p-2 text-foreground nav:p-3">
      <a href="#content" className="sr-only z-50 rounded-md bg-card p-3 text-sm font-medium focus:not-sr-only focus:absolute focus:top-2 focus:left-2">
        Skip to content
      </a>

      <aside className={cn(glass, 'relative hidden shrink-0 flex-col gap-4 overflow-y-auto p-3 transition-[width] motion-reduce:transition-none nav:flex', collapsed ? 'w-16' : 'w-60')}>
        <div className={cn('flex items-center justify-between gap-2', collapsed && 'flex-col')}>
          {brandBlock(collapsed)}
          <Button variant="ghost" size="icon-sm" aria-label={collapsed ? 'Expand menu' : 'Collapse menu'} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}><PanelLeftIcon /></Button>
        </div>
        <nav aria-label="Main"><SideMenu sections={sections} current={current} collapsed={collapsed} /></nav>
        {footer && <div className="mt-auto">{footer({ small: collapsed, leaveMenu: (then) => then() })}</div>}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-2 nav:gap-3">
        <header className="flex min-h-14 shrink-0 items-center gap-2 pt-[env(safe-area-inset-top)] nav:px-3 min-[1280px]:px-6">
          <Sheet open={drawer} onOpenChange={setDrawer}>
            <SheetTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="Open menu" className="nav:hidden"><MenuIcon /></Button></SheetTrigger>
            <SheetContent side="left" className="max-w-72 overflow-y-auto p-4" aria-describedby={undefined}
              // One tick later, after the drawer has given focus back to the menu button.
              onCloseAutoFocus={() => { const then = afterDrawer.current; afterDrawer.current = null; if (then) setTimeout(then); }}>
              <SheetTitle className="sr-only">{brand.name} menu</SheetTitle>
              <div className="grid content-start gap-4">
                {brandBlock()}
                <nav aria-label="Main"><SideMenu sections={sections} current={current} onNavigate={() => setDrawer(false)} /></nav>
                {footer?.({ small: false, leaveMenu: (then) => { afterDrawer.current = then; setDrawer(false); } })}
              </div>
            </SheetContent>
          </Sheet>
          <div className="min-w-0">{lead}</div>
          {/* Beside the buttons on a narrow screen; in the middle of the row on a wide one. */}
          <div className="ml-auto flex justify-end lg:min-w-0 lg:flex-1 lg:justify-center lg:px-3">{search}</div>
          <div className="flex min-w-0 items-center gap-2"><ThemeToggle />{actions}</div>
        </header>
        {/* `relative`: hidden labels are absolutely placed. Without it they escape this scrolling box and make the
            whole window scroll into empty space. The menu needs it for the same reason. */}
        <main id="content" tabIndex={-1} className="relative min-h-0 flex-1 overflow-y-auto rounded-2xl p-2 outline-none nav:p-3 min-[1280px]:p-6">
          {/* Every page sits in the middle, however wide the screen is. */}
          <div className="w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}
