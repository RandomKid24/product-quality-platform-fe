'use client';

import * as React from 'react';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from './icons';
import { Tooltip } from './tooltip';
import { useDragLift } from './motion-hooks';
import { cn } from '@/lib/utils';

export interface OrderlaneStatus {
  key: string;
  label: string;
  /** Class for the dot beside the name, such as "bg-info". */
  dot?: string;
  /** The number in the header, when the column does not hold every card. Otherwise the cards are counted. */
  count?: number;
  /** A second header line, such as a money total. */
  note?: React.ReactNode;
  /** Shown instead of the cards, such as loading or an error. */
  state?: React.ReactNode;
  /** Shown under the cards. */
  footer?: React.ReactNode;
}
export interface OrderlaneGroup {
  id: string;
  label: string;
  statuses: OrderlaneStatus[];
}

/**
 * Board in three levels: status groups that collapse, fixed-width status columns, and cards you drag between columns.
 * Controlled: `value` maps a status key to its cards and `onMove` says which card was dropped where, so you can save it or
 * ask for a reason first. Mouse and touch (press and hold) dragging; give each card a "Move to" menu for the keyboard.
 * The board scrolls sideways when you drag near its edges. `renderCard` draws the inside of a card, the board draws its frame.
 */
export function OrderlaneKanban<T extends { id: string | number }>({
  label,
  groups,
  value,
  onMove,
  renderCard,
  onCardClick,
  onAdd,
  isLocked,
  isBusy,
  unit = ['card', 'cards'],
  emptyText = 'Nothing here',
  className,
}: {
  /** The board's accessible name. */
  label: string;
  groups: OrderlaneGroup[];
  value: Record<string, T[]>;
  onMove: (item: T, to: string) => void;
  renderCard: (item: T) => React.ReactNode;
  /** A click on the card itself. Links and buttons inside it keep their own. */
  onCardClick?: (item: T) => void;
  /** Shows a + in each column header. */
  onAdd?: (statusKey: string) => void;
  /** Locked cards can't be dragged. */
  isLocked?: (item: T) => boolean;
  /** A card being saved: faded, and not draggable meanwhile. */
  isBusy?: (item: T) => boolean;
  /** What the cards are called in a group header: one, then many. */
  unit?: [string, string];
  emptyText?: string;
  className?: string;
}) {
  const [closed, setClosed] = React.useState<Record<string, boolean>>({});
  const board = React.useRef<HTMLDivElement>(null);
  const { drag, start } = useDragLift<string>({
    locate: (x, y) => {
      const edge = board.current!.getBoundingClientRect();
      if (x > edge.right - 64) board.current!.scrollLeft += 18;
      else if (x < edge.left + 64) board.current!.scrollLeft -= 18;
      return document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-column]')?.dataset.column ?? null;
    },
    // The server keeps no order inside a column, so only a change of column does anything.
    drop: (id, to) => {
      for (const [from, cards] of Object.entries(value)) {
        const item = cards.find((c) => String(c.id) === id);
        if (item && from !== to) return onMove(item, to);
      }
    },
  });
  const countOf = (s: OrderlaneStatus) => s.count ?? value[s.key]?.length ?? 0;

  const column = (s: OrderlaneStatus) => {
    const cards = value[s.key] ?? [];
    return (
      <section
        key={s.key}
        aria-label={s.label}
        data-column={s.key}
        className={cn(
          'flex max-h-[max(24rem,calc(100dvh-19rem))] w-[78vw] max-w-72 shrink-0 flex-col overflow-hidden rounded-xl border bg-card sm:w-72',
          drag?.slot === s.key && 'border-primary ring-2 ring-primary/30',
        )}
      >
        <div className="shrink-0 border-b bg-muted px-3 py-2">
          <div className="flex min-h-7 items-center gap-2">
            <span aria-hidden className={cn('size-2 shrink-0 rounded-full', s.dot ?? 'bg-muted-foreground')} />
            <h3 className="min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">{s.label}</h3>
            <span className="ml-auto text-sm text-muted-foreground tabular-nums">{s.state ? '' : countOf(s)}</span>
            {onAdd && (
              <Tooltip content={`Add to ${s.label}`}>
              <button type="button" aria-label={`Add to ${s.label}`} onClick={() => onAdd(s.key)} className="-mr-1 grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-card hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:size-11">
                <PlusIcon className="size-4" />
              </button>
              </Tooltip>
            )}
          </div>
          {s.note && <p className="text-xs text-muted-foreground tabular-nums">{s.note}</p>}
        </div>
        <div className="min-h-24 flex-1 overflow-y-auto p-2">
          {s.state ?? (cards.length === 0 ? (
            <p className="rounded-lg border border-dashed py-4 text-center text-xs text-muted-foreground">{emptyText}</p>
          ) : (
            <ul className="grid gap-2">
              {cards.map((item) => {
                const id = String(item.id);
                const fixed = isLocked?.(item) ?? false;
                const busy = isBusy?.(item) ?? false;
                return (
                  <li
                    key={id}
                    onPointerDown={fixed || busy ? undefined : start(id)}
                    onDragStart={(e) => e.preventDefault()}
                    onClick={(e) => {
                      // A menu drawn outside the card still bubbles its clicks here.
                      const target = e.target as HTMLElement;
                      if (e.currentTarget.contains(target) && !target.closest('a, button, label, input')) onCardClick?.(item);
                    }}
                    className={cn(
                      'grid min-w-0 gap-2 rounded-lg border bg-card p-3 shadow-sm select-none [-webkit-touch-callout:none] hover:border-muted-foreground/40',
                      fixed ? (onCardClick ? 'cursor-pointer' : '') : 'cursor-grab',
                      (busy || drag?.id === id) && 'opacity-50',
                    )}
                  >
                    {renderCard(item)}
                  </li>
                );
              })}
            </ul>
          ))}
          {s.footer}
        </div>
      </section>
    );
  };

  return (
    <div ref={board} role="group" aria-label={label} data-scrolls className={cn('relative flex items-start gap-3 overflow-x-auto pb-4', className)}>
      {groups.filter((g) => g.statuses.length > 0).map((g) => {
        const total = g.statuses.reduce((n, s) => n + countOf(s), 0);
        const noun = total === 1 ? unit[0] : unit[1];
        const toggle = () => setClosed((c) => ({ ...c, [g.id]: !c[g.id] }));
        return closed[g.id] ? (
          <button key={g.id} type="button" onClick={toggle} aria-expanded={false} aria-label={`${g.label}, ${total} ${noun}`} data-group={g.id}
            className="flex min-h-40 w-12 shrink-0 flex-col items-center gap-2 rounded-xl border bg-muted py-3 hover:border-muted-foreground/40 focus-visible:outline-2 focus-visible:outline-ring">
            <ChevronRightIcon className="size-4 text-muted-foreground" />
            <span className="text-xs font-semibold [writing-mode:vertical-rl]">{g.label}</span>
            <span className="text-xs text-muted-foreground tabular-nums">{total}</span>
          </button>
        ) : (
          <div key={g.id} data-group={g.id} className="flex shrink-0 flex-col gap-2 rounded-xl border bg-muted/60 p-2">
            <button type="button" onClick={toggle} aria-expanded aria-label={`${g.label}, ${total} ${noun}`}
              className="flex min-h-8 w-full items-center gap-2 rounded-md px-1 text-left focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:min-h-11">
              <h2 className="text-sm font-semibold">{g.label}</h2>
              <span className="truncate text-xs text-muted-foreground tabular-nums">{total} {noun}</span>
              <ChevronLeftIcon className="ml-auto size-4 shrink-0 text-muted-foreground" />
            </button>
            <div className="flex items-start gap-2">{g.statuses.map(column)}</div>
          </div>
        );
      })}
    </div>
  );
}
