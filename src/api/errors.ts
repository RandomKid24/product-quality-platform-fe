import { keepPreviousData, useInfiniteQuery, useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, isStatus } from './client'
import { useThenRefreshBadges } from './inbox'
import type { Named, SavedTicket } from './tickets'

export interface ErrorItem {
  id: number
  title: string
  error_type: string
  severity: string
  status: string
  product: Named
  occurrence_count: number
  affected_user_count: number
  first_seen: string
  last_seen: string
  is_unread: boolean
  /** It came back after being resolved, and is still open. */
  is_regression: boolean
  regression_count: number
  /** First seen in the current release. */
  new_in_release: boolean
  first_version: string
  /** Occurrences per day, oldest first: 14 in lists, 30 on the detail. */
  daily: number[]
  rising: boolean
}
export interface ErrorList { results: ErrorItem[]; count: number; open_count: number; regressed_count: number; page: number; pages: number }
export interface LinkedTicket { id: number; key: string; title: string; status: string }
export interface ErrorDetail extends ErrorItem {
  fingerprint: string
  by_version: { version: string; count: number }[]
  linked_tickets: LinkedTicket[]
}
export interface Occurrence {
  id: number
  created_at: string
  environment: string
  version?: string | null
  user_ref: string
  page_url: string
  device: string
  os: string
  browser: string
  stacktrace: string
}
export interface OccurrenceList { results: Occurrence[]; count: number; page: number; pages: number }

export const ERROR_PARAMS = ['q', 'status', 'severity', 'product', 'regressed', 'sort', 'page', 'per_page'] as const
export const ERROR_FILTER_KEYS = ['q', 'status', 'severity', 'product', 'regressed']

const notMissing = (query: { state: { error: Error | null } }) => !isStatus(query.state.error, 404)

export const useErrors = (query: string) =>
  useQuery({ queryKey: ['errors', query], queryFn: () => api<ErrorList>('GET', `/errors/${query}`), placeholderData: keepPreviousData })

/** Loading an error marks it as read on the server. Only call this for the error that is open, never to preload. */
export function useError(id: number) {
  return useQuery({ queryKey: ['error', id], queryFn: useThenRefreshBadges<ErrorDetail>(`/errors/${id}/`), refetchOnWindowFocus: notMissing })
}

export const useOccurrences = (id: number) =>
  useInfiniteQuery({
    queryKey: ['error-occurrences', id],
    queryFn: ({ pageParam }) => api<OccurrenceList>('GET', `/errors/${id}/occurrences/${pageParam > 1 ? `?page=${pageParam}` : ''}`),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
    refetchOnWindowFocus: notMissing,
  })

/** Resolve and ignore have their own endpoints, which write their own history. Other statuses go through status/. */
export type ErrorChange = { path: 'resolve/' | 'ignore/' } | { path: 'status/'; status: string }

export function useChangeError(id: number, failed: (error: Error) => void) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (change: ErrorChange) =>
      api<ErrorItem>('POST', `/errors/${id}/${change.path}`, change.path === 'status/' ? { status: change.status } : undefined),
    onError: failed,
    onSettled: () =>
      Promise.all([client.invalidateQueries({ queryKey: ['errors'] }), client.invalidateQueries({ queryKey: ['error', id] })]),
  })
}

/** Makes a NEW ticket on every call, so it is never retried and the button stays off while any call is running. */
export function useConvertError(id: number, on: { made: (ticket: SavedTicket) => void; failed: (error: Error) => void }) {
  const client = useQueryClient()
  const key = ['convert-error', id]
  const mutation = useMutation({
    mutationKey: key,
    mutationFn: () => api<SavedTicket>('POST', `/errors/${id}/convert-to-ticket/`),
    onSuccess: on.made,
    onError: on.failed,
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ['tickets'] })
      return client.invalidateQueries({ queryKey: ['error', id] })
    },
  })
  // Also true after leaving the page and coming back while the request is still on its way.
  const running = useMutationState({ filters: { mutationKey: key, status: 'pending' } }).length > 0
  return { running, start: () => { if (!client.isMutating({ mutationKey: key })) mutation.mutate() } }
}

export interface NewError { product_id: number; title: string; error_type: string; severity: string; environment: string; stacktrace: string; page: string }
/** 201 is a new group (one occurrence); 200 joined one that was there. */
export function useAddError() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: NewError) => api<ErrorItem>('POST', '/errors/', body),
    onSuccess: () => void client.invalidateQueries({ queryKey: ['errors'] }),
  })
}

export const useDeleteError = (id: number) => useMutation({ mutationFn: () => api<void>('DELETE', `/errors/${id}/`) })

/** Forget a deleted error. Call after leaving its page, so it is not asked for again. */
export function useForgetError() {
  const client = useQueryClient()
  return (id: number) => {
    client.removeQueries({ queryKey: ['error', id] })
    client.removeQueries({ queryKey: ['error-occurrences', id] })
    void client.invalidateQueries({ queryKey: ['errors'] })
  }
}
