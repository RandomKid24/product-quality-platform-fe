import { keepPreviousData, queryOptions, useInfiniteQuery, useMutation, useMutationState, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Mention } from '@/lib/text'
import { api, isStatus } from './client'
import { useThenRefreshBadges } from './inbox'

export interface Option { value: string; label: string }
export interface Meta {
  ticket_statuses: Option[]; ticket_priorities: Option[]; ticket_types: Option[]; roles: Option[]
  error_statuses: Option[]; error_severities: Option[]; notification_kinds: Option[]
  product_icons: string[]; product_environments: Option[]; project_stages: Option[]
  lead_statuses: Option[]; survey_types: Option[]; survey_statuses: Option[]; rule_triggers: Option[]; rule_actions: Option[]
  dsr_categories: Option[]; dsr_statuses: Option[]; leave_statuses: Option[]; expense_categories: Option[]; correction_statuses: Option[]
}
/** The server's label for a value, or the value itself while the labels load. */
export const labelOf = (options: Option[] | undefined, value: string) => options?.find((o) => o.value === value)?.label ?? value

export const peopleNames = (people: Named[]) => people.map((p) => p.name).join(', ')

export interface Named { id: number; name: string }
export interface TicketFilterOptions { products: Named[]; assignees: Named[] }

export interface Ticket {
  id: number
  key: string
  title: string
  type: string
  status: string
  priority: string
  product: Named | null
  assignees: Named[]
  deadline: string | null
  is_overdue: boolean
  created_at: string
  updated_at: string
}
export interface TicketRow extends Ticket { is_unread: boolean }
export interface TicketList { results: TicketRow[]; count: number; open_count: number; page: number; pages: number }

export interface TicketActivity { id: number; event_type: string; title: string; description: string; actor: Named | null; created_at: string }
export interface TicketDetail extends Ticket {
  description: string
  source: 'manual' | 'auto' | 'customer_portal'
  created_by: Named | null
  former_assignees: string
  watcher_count: number
  following: boolean
  can_delete: boolean
  linked_error_group: { id: number } | null
  milestone: Named | null
  activity: TicketActivity[]
}
export interface Comment { id: number; author: Named | null; body: string; mentions: Mention[]; created_at: string }
export interface CommentPage { results: Comment[]; count: number; page: number; pages: number }

/** The list settings the server understands. They live in the page address under the same names. */
export const LIST_PARAMS = ['q', 'status', 'priority', 'type', 'product', 'assigned', 'overdue', 'sort', 'page', 'per_page'] as const

export function listQuery(params: URLSearchParams, keys: readonly string[] = LIST_PARAMS) {
  const out = new URLSearchParams()
  for (const key of keys) {
    const value = params.get(key)
    if (value) out.set(key, value)
  }
  const text = out.toString()
  return text ? `?${text}` : ''
}

// A 404 is an answer ("not found"), so it is not retried when the window is focused again.
const notMissing = (query: { state: { error: Error | null } }) => !isStatus(query.state.error, 404)

export const useMeta = () => useQuery({ queryKey: ['meta'], queryFn: () => api<Meta>('GET', '/meta/'), staleTime: Infinity })

export const useTicketFilters = () =>
  useQuery({ queryKey: ['ticket-filters'], queryFn: () => api<TicketFilterOptions>('GET', '/tickets/filters/'), staleTime: 60_000 })

const ticketList = (query: string) =>
  queryOptions({ queryKey: ['tickets', query], queryFn: () => api<TicketList>('GET', `/tickets/${query}`), placeholderData: keepPreviousData })

export const useTickets = (query: string) => useQuery(ticketList(query))

export const BOARD_COLUMN_SIZE = 20

/** The first tickets of each status: the board is the list asked once per column. */
export function useBoardColumns(params: URLSearchParams, statuses: string[]) {
  return useQueries({
    queries: statuses.map((status) => {
      const column = new URLSearchParams(params)
      column.delete('page')
      column.set('status', status)
      column.set('per_page', String(BOARD_COLUMN_SIZE))
      return ticketList(listQuery(column))
    }),
  })
}

/** Loading a ticket marks it as read on the server. Only call this for the ticket that is open, never to preload. */
export function useTicket(id: number) {
  return useQuery({ queryKey: ['ticket', id], queryFn: useThenRefreshBadges<TicketDetail>(`/tickets/${id}/`), refetchOnWindowFocus: notMissing })
}

export const useComments = (id: number) =>
  useInfiniteQuery({
    queryKey: ['ticket-comments', id],
    queryFn: ({ pageParam }) => api<CommentPage>('GET', `/tickets/${id}/comments/${pageParam > 1 ? `?page=${pageParam}` : ''}`),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
    refetchOnWindowFocus: notMissing,
  })

/** What the server answers after any change to a ticket. Show `warning` when it is set. */
export interface SavedTicket extends Ticket { warning: string | null }

const MOVE_KEY = ['move-ticket']
export interface Move { ticket: TicketRow; status: string }

/** Move a ticket to another status. Cards move at once and go back if the server refuses. */
export function useMoveTicket(on: { saved: (saved: SavedTicket, move: Move) => void; failed: (error: Error, move: Move) => void }) {
  const client = useQueryClient()
  return useMutation({
    mutationKey: MOVE_KEY,
    mutationFn: ({ ticket, status }: Move) => api<SavedTicket>('POST', `/tickets/${ticket.id}/status/`, { status }),
    onMutate: async ({ ticket, status }) => {
      await client.cancelQueries({ queryKey: ['tickets'] })
      const before = client.getQueriesData<TicketList>({ queryKey: ['tickets'], type: 'active' })
      for (const [key, data] of before) {
        if (!data) continue
        const column = new URLSearchParams(key[1] as string).get('status')
        if (column === ticket.status)
          client.setQueryData<TicketList>(key, { ...data, count: data.count - 1, results: data.results.filter((t) => t.id !== ticket.id) })
        else if (column === status)
          client.setQueryData<TicketList>(key, { ...data, count: data.count + 1, results: [{ ...ticket, status }, ...data.results] })
      }
      return { before }
    },
    onSuccess: on.saved,
    onError: (error, move, context) => {
      for (const [key, data] of context?.before ?? []) client.setQueryData(key, data)
      on.failed(error, move)
    },
    // The server decides the order and the open count. A ticket that is not on screen is only marked old, so it is not marked read.
    onSettled: (_saved, _error, { ticket }) =>
      Promise.all([client.invalidateQueries({ queryKey: ['tickets'] }), client.invalidateQueries({ queryKey: ['ticket', ticket.id] })]),
  })
}

/** The ids of tickets whose move is still being saved. */
export const useMovingTickets = () =>
  useMutationState({ filters: { mutationKey: MOVE_KEY, status: 'pending' }, select: (m) => (m.state.variables as Move).ticket.id })

/** Who can be assigned to, or mentioned on, a ticket of this product. Not the same list as the filters. */
export const usePeople = (product: number | null, enabled = true) =>
  useQuery({
    queryKey: ['ticket-people', product],
    queryFn: () => api<{ people: Mention[] }>('GET', `/tickets/people/${product ? `?product=${product}` : ''}`),
    select: (data) => data.people,
    staleTime: 60_000,
    enabled,
  })

export interface TicketFields {
  title: string
  description: string
  type: string
  priority: string
  product: number | null
  assignees: number[]
  deadline: string | null
}

export interface Change { path: '' | 'status/' | 'priority/' | 'assign/' | 'deadline/'; body: object; method?: 'PATCH' }

/** One change to the ticket that is open. */
export function useChangeTicket(id: number, on: { saved: (saved: SavedTicket) => void; failed: (error: Error) => void }) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ path, body, method }: Change) => api<SavedTicket>(method ?? 'POST', `/tickets/${id}/${path}`, body),
    onSuccess: on.saved,
    onError: on.failed,
    onSettled: () =>
      Promise.all([client.invalidateQueries({ queryKey: ['tickets'] }), client.invalidateQueries({ queryKey: ['ticket', id] })]),
  })
}

export function useCreateTicket() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (fields: TicketFields) => api<SavedTicket>('POST', '/tickets/', fields),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['tickets'] })
      void client.invalidateQueries({ queryKey: ['ticket-filters'] })
    },
  })
}

export function useFollow(id: number, failed: (error: Error) => void) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (following: boolean) => api<{ following: boolean; watcher_count: number }>('POST', `/tickets/${id}/follow/`, { following }),
    onError: failed,
    onSettled: () => client.invalidateQueries({ queryKey: ['ticket', id] }),
  })
}

export function useAddComment(id: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: string) => api<Comment>('POST', `/tickets/${id}/comments/`, { body }),
    onSuccess: () =>
      Promise.all([client.invalidateQueries({ queryKey: ['ticket-comments', id] }), client.invalidateQueries({ queryKey: ['ticket', id] })]),
  })
}

export const useDeleteTicket = (id: number) => useMutation({ mutationFn: () => api<void>('DELETE', `/tickets/${id}/`) })

/** Forget a deleted ticket. Call after leaving its page, so it is not asked for again. */
export function useForgetTicket() {
  const client = useQueryClient()
  return (id: number) => {
    client.removeQueries({ queryKey: ['ticket', id] })
    client.removeQueries({ queryKey: ['ticket-comments', id] })
    void client.invalidateQueries({ queryKey: ['tickets'] })
  }
}

export function useDeleteTickets() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (ids: number[]) => api<{ deleted: number }>('POST', '/tickets/bulk-delete/', { ids }),
    onSettled: () => client.invalidateQueries({ queryKey: ['tickets'] }),
  })
}
