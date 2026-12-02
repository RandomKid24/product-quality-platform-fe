import { useCallback, useState } from 'react'

/** Every Home widget, in the order a new person sees them. */
export const WIDGETS = ['today', 'tickets', 'errors', 'dsr', 'my-tickets', 'todos', 'pulse', 'week', 'leave', 'company', 'approvals', 'team', 'activity'] as const
export type WidgetId = (typeof WIDGETS)[number]

interface Saved { order: WidgetId[]; hidden: WidgetId[] }

const key = (userId: number) => `home-layout:${userId}`
const known = (v: unknown): v is WidgetId => typeof v === 'string' && (WIDGETS as readonly string[]).includes(v)

/** Reads what this browser kept for this person. A widget added later shows up at the end; a removed one is dropped. */
function read(userId: number): Saved {
  let order: WidgetId[] = []
  let hidden: WidgetId[] = []
  try {
    const raw = JSON.parse(localStorage.getItem(key(userId)) ?? 'null') as { order?: unknown[]; hidden?: unknown[] } | null
    order = (raw?.order ?? []).filter(known)
    hidden = (raw?.hidden ?? []).filter(known)
  } catch {
    // Unreadable: start from the default layout.
  }
  order = [...new Set(order)]
  return { order: [...order, ...WIDGETS.filter((w) => !order.includes(w))], hidden: [...new Set(hidden)] }
}

/**
 * Which widgets show on Home and in what order, kept in this browser for each person (never on the server, never
 * shared between people on one computer). The layout is not secret, so it is the one thing besides the theme in storage.
 */
export function useHomeLayout(userId: number) {
  const [state, setState] = useState(() => read(userId))
  const change = useCallback((next: Saved) => {
    setState(next)
    try {
      localStorage.setItem(key(userId), JSON.stringify(next))
    } catch {
      // Storage is full or off: the layout still works until the page is closed.
    }
  }, [userId])

  const move = (id: WidgetId, to: number) => {
    const without = state.order.filter((w) => w !== id)
    without.splice(Math.max(0, Math.min(to, without.length)), 0, id)
    change({ ...state, order: without })
  }
  return {
    order: state.order,
    hidden: state.hidden,
    move,
    /** One step: -1 earlier, +1 later among the widgets that are showing. */
    nudge: (id: WidgetId, step: -1 | 1, visible: WidgetId[]) => {
      const at = visible.indexOf(id)
      const target = visible[at + step]
      if (target) move(id, state.order.filter((w) => w !== id).indexOf(target) + (step === 1 ? 1 : 0))
    },
    hide: (id: WidgetId) => change({ ...state, hidden: [...state.hidden, id] }),
    show: (id: WidgetId) => change({ order: [...state.order.filter((w) => w !== id), id], hidden: state.hidden.filter((w) => w !== id) }),
    reset: () => change({ order: [...WIDGETS], hidden: [] }),
    isDefault: state.hidden.length === 0 && state.order.every((w, i) => w === WIDGETS[i]),
  }
}

/**
 * Column spans that fill every row, so removing or moving a widget never leaves a hole.
 * A row is `units` wide; a normal widget wants `size` units and a wide one wants `wide`.
 * Widgets go in order, and what is left in a row is shared out among the widgets in it.
 */
export function pack(items: { wide: boolean }[], units: number, size: number, wide: number): number[] {
  const spans = items.map((item) => Math.min(units, item.wide ? wide : size))
  let start = 0
  while (start < items.length) {
    let end = start
    let used = 0
    while (end < items.length && used + spans[end] <= units) used += spans[end++]
    for (let left = units - used, i = start; left > 0; left--, i = i + 1 >= end ? start : i + 1) spans[i]++
    start = end
  }
  return spans
}
