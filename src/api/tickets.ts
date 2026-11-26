// Read only: the backend has no ticket create or edit endpoints yet.
import { keepPreviousData, queryOptions, useInfiniteQuery, useQueries, useQuery } from '@tanstack/react-query'
import type { Mention } from '@/lib/text'
import { api, isStatus } from './client'

export interface Option { value: string; label: string }
export interface Meta { ticket_statuses: Option[]; ticket_priorities: Option[]; ticket_types: Option[]; roles: Option[] }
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
export interface TicketList { results: Ticket[]; count: number; open_count: number; page: number; pages: number }

export interface TicketActivity { id: number; event_type: string; title: string; description: string; actor: Named | null; created_at: string }
export interface TicketDetail extends Ticket {
  description: string
  source: 'manual' | 'auto' | 'customer_portal'
  created_by: Named | null
  former_assignees: string
  watcher_count: number
  following: boolean
  linked_error_group: { id: number } | null
  milestone: Named | null
  activity: TicketActivity[]
}
export interface Comment { id: number; author: Named | null; body: string; mentions: Mention[]; created_at: string }
export interface CommentPage { results: Comment[]; count: number; page: number; pages: number }

/** The list settings the server understands. They live in the page address under the same names. */
export const LIST_PARAMS = ['q', 'status', 'priority', 'type', 'product', 'assigned', 'overdue', 'sort', 'page', 'per_page'] as const

export function listQuery(params: URLSearchParams) {
  const out = new URLSearchParams()
  for (const key of LIST_PARAMS) {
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
export const useTicket = (id: number) =>
  useQuery({ queryKey: ['ticket', id], queryFn: () => api<TicketDetail>('GET', `/tickets/${id}/`), refetchOnWindowFocus: notMissing })

export const useComments = (id: number) =>
  useInfiniteQuery({
    queryKey: ['ticket-comments', id],
    queryFn: ({ pageParam }) => api<CommentPage>('GET', `/tickets/${id}/comments/${pageParam > 1 ? `?page=${pageParam}` : ''}`),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
    refetchOnWindowFocus: notMissing,
  })
