import { useCallback, useState } from 'react'

/** Every Home widget, in the order a new person sees them. */
export const WIDGETS = ['today', 'tickets', 'errors', 'approvals', 'team', 'my-tickets', 'todos', 'dsr', 'reminders', 'week', 'leave', 'company', 'activity', 'pulse'] as const
export type WidgetId = (typeof WIDGETS)[number]

interface Saved { order: WidgetId[]; hidden: WidgetId[] }

/** Raised when the default order changes, so an order kept by an older version gives way to the new one (hidden widgets stay hidden). */
const VERSION = 3

const key = (userId: number) => `home-layout:${userId}`
const known = (v: unknown): v is WidgetId => typeof v === 'string' && (WIDGETS as readonly string[]).includes(v)

/** Reads what this browser kept for this person. A widget added later shows up at the end; a removed one is dropped. */
function read(userId: number): Saved {
  let order: WidgetId[] = []
  let hidden: WidgetId[] = []
  try {
    const raw = JSON.parse(localStorage.getItem(key(userId)) ?? 'null') as { v?: number; order?: unknown[]; hidden?: unknown[] } | null
    order = raw?.v === VERSION ? (raw.order ?? []).filter(known) : []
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
      localStorage.setItem(key(userId), JSON.stringify({ v: VERSION, ...next }))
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
