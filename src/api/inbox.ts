import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, isStatus } from './client'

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
