import type { SearchItem } from '@/api/inbox'
import { appPath } from '@/lib/appPath'

/** A result opens by its group's kind and its id. Kinds not listed here have no screen yet. */
const BY_KIND: Record<string, (id: number) => string> = {
  tickets: (id) => `/tickets/${id}`,
  errors: (id) => `/errors/${id}`,
  products: (id) => `/products/${id}`,
  log: (id) => `/products/${id}`, // the id is the product's
  surveys: (id) => `/surveys/${id}`,
  rules: (id) => `/automation/${id}/edit`,
  dsr: () => '/dsr/log', // an entry has no page of its own
  expenses: (id) => `/expenses/${id}`,
  feedback: () => '/customer-success', // all feedback is on this one screen
}

export function resultPath(kind: string, item: SearchItem): string | null {
  // Pages have no id, and a notification points wherever its own link says.
  if (kind === 'pages') return appPath(item.url)
  if (kind === 'notifications') return appPath(item.url) ?? '/notifications'
  // Your own leave and the team's share a kind: the link says which screen.
  if (kind === 'leave') return appPath(item.url)
  // These link to a day, a person's month or the corrections list, so follow the link.
  if (kind === 'corrections' || kind === 'people') return appPath(item.url) ?? null
  // A person's id is a user id; the team screens need a membership id.
  return item.id === null ? null : (BY_KIND[kind]?.(item.id) ?? null)
}
