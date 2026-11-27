import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, isStatus } from './client'
import { BADGES_KEY } from './queryClient'

export interface SearchItem {
  /** The thing named by the group's kind (log: the product; people: the user). null for pages. */
  id: number | null
  title: string
  subtitle: string
  snippet?: string
  /** A path on the old website. */
  url: string
}
/** `kind` can repeat (leave), so it is not a key. */
export interface SearchGroup { kind: string; label: string; items: SearchItem[] }

export const useSearch = (q: string) =>
  useQuery({
    queryKey: ['search', q],
    queryFn: () => api<{ groups: SearchGroup[] }>('GET', `/search/?q=${encodeURIComponent(q)}`),
    placeholderData: keepPreviousData,
    gcTime: 0,
    throwOnError: false, // the palette shows its own errors
  })

export interface Notification {
  id: number
  kind: string
  title: string
  body: string
  url: string
  actor: string | null
  read: boolean
  created_at: string
}
export interface NotificationList { results: Notification[]; unread: number; count: number; page: number; pages: number }

export const NOTIFICATIONS = ['notifications']
export const NOTIFICATION_PARAMS = ['filter', 'kind', 'page', 'per_page']
const list = (query: string) => ({
  queryKey: [...NOTIFICATIONS, query],
  queryFn: () => api<NotificationList>('GET', `/notifications/${query}`),
})

export const useNotifications = (query: string) =>
  useQuery({ ...list(query), placeholderData: (previous: NotificationList | undefined) => previous })

// ponytail: asks once a minute; there is no live socket in this app yet.
export const useBell = () =>
  useQuery({
    ...list('?per_page=10'),
    refetchInterval: (query) => (isStatus(query.state.error, 403, 404) ? false : 60_000),
    throwOnError: false, // a failing bell must not replace the page
  })

/** A read that changes notifications on the server (leads marks some read, Home adds reminders): ask the bell again after it. */
export function useThenRefreshBell<T>(path: string) {
  const client = useQueryClient()
  return async () => {
    const data = await api<T>('GET', path)
    void client.invalidateQueries({ queryKey: NOTIFICATIONS })
    return data
  }
}

/** `id` marks one; without it, all. */
export function useMarkRead() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id?: number) => api<{ unread: number }>('POST', id === undefined ? '/notifications/read-all/' : `/notifications/${id}/read/`),
    onSettled: () => client.invalidateQueries({ queryKey: NOTIFICATIONS }),
  })
}

export interface Badges {
  /** Open and unread, among those this person can open. The same for errors. */
  open_tickets: number
  open_errors: number
  unread_notifications: number
  pending_corrections: number
  new_leads: number
}

/** The page is part of the key, so every new page asks again; the old numbers stay until the new ones arrive. */
export const useBadges = (page: string, company: number | undefined) =>
  useQuery({
    queryKey: [...BADGES_KEY, company, page],
    queryFn: () => api<Badges>('GET', '/badges/'),
    enabled: company !== undefined,
    placeholderData: (previous: Badges | undefined, query) => (query?.queryKey[1] === company ? previous : undefined),
    gcTime: 0,
    throwOnError: false, // a missing count must not replace the page
  })

/** Opening a ticket or an error marks it read on the server: ask for the counts again after it. */
export function useThenRefreshBadges<T>(path: string) {
  const client = useQueryClient()
  return async () => {
    const data = await api<T>('GET', path)
    void client.invalidateQueries({ queryKey: BADGES_KEY })
    return data
  }
}

/** Marks the ticked rows read. The server leaves out any the person cannot open. At most 500 at once. */
export function useMarkSelected(kind: 'ticket' | 'error') {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (ids: number[]) => api<{ marked: number; badges: Badges }>('POST', '/notifications/mark-read/', { kind, ids }),
    onSettled: () => Promise.all([client.invalidateQueries({ queryKey: [`${kind}s`] }), client.invalidateQueries({ queryKey: NOTIFICATIONS })]),
  })
}
