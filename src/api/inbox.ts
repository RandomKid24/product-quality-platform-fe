import { useMemo } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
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

const BELL = '?per_page=10'
const BELL_SIZE = 10

/** Asked once; after that new rows arrive over the socket (`useLiveNotices`). Never on a timer or on focus. */
export const useBell = () =>
  useQuery({
    ...list(BELL),
    staleTime: Infinity,
    throwOnError: false, // a failing bell must not replace the page
  })

/** A new notification as the socket sends it: `to` is the old website's path, and no actor is "". */
export interface LiveNotice extends Omit<Notification, 'url' | 'actor'> { url: string; to: string; actor: string }

export function useLiveNotices() {
  const client = useQueryClient()
  return useMemo(() => ({
    /** Puts a pushed notification in the bell without asking the server. */
    add({ to, actor, ...rest }: LiveNotice, unread: number) {
      const notice: Notification = { ...rest, url: to, actor: actor || null }
      const key = [...NOTIFICATIONS, BELL]
      client.setQueryData<NotificationList>(key, (now) => now && {
        ...now, unread, results: [notice, ...now.results.filter((n) => n.id !== notice.id)].slice(0, BELL_SIZE),
      })
      // Other lists are only marked old: they ask again when next opened. A bell still loading is left alone.
      void client.invalidateQueries({ queryKey: NOTIFICATIONS, predicate: (query) => query.queryKey[1] !== BELL, refetchType: 'none' })
    },
    /** After the socket was down: ask once for what was missed. */
    catchUp: () => void client.invalidateQueries({ queryKey: NOTIFICATIONS }),
  }), [client])
}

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
