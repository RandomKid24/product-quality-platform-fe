import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, isStatus } from './client'
import { SESSION_KEY } from './queryClient'
import type { Ticket } from './tickets'

export interface Member {
  /** The membership id: use it in team/ paths. */
  id: number
  /** Use it for tickets' assignees. */
  user_id: number
  username: string
  name: string
  first_name: string
  last_name: string
  /** Null unless you are an owner, admin or this person. */
  email: string | null
  discord_id: string | null
  role: string
  is_leave_approver: boolean
  late_exempt: boolean
  joined_at: string
  is_you: boolean
  can_edit: boolean
  can_remove: boolean
}
export interface TeamList { results: Member[]; role_counts: Record<string, number>; can_manage: boolean; count: number; page: number; pages: number }
export interface MemberPage { member: Member; open_count: number; resolved_30d: number; tickets: Ticket[]; on_time_streak: number; milestones: string[] }
export interface NewMember { username: string; email: string; password: string; first_name: string; last_name: string; role: string }
export type MemberChanges = Partial<Pick<Member, 'first_name' | 'last_name' | 'role' | 'is_leave_approver' | 'late_exempt'> & { email: string; discord_id: string }>

export const TEAM_FILTER_KEYS = ['q', 'role']
export const TEAM_PARAMS = [...TEAM_FILTER_KEYS, 'sort', 'page', 'per_page']

export const useTeam = (query: string) =>
  useQuery({ queryKey: ['team', query], queryFn: () => api<TeamList>('GET', `/team/${query}`), placeholderData: keepPreviousData })

export const useMember = (id: number) =>
  useQuery({
    queryKey: ['member', id],
    queryFn: () => api<MemberPage>('GET', `/team/${id}/`),
    refetchOnWindowFocus: (query) => !isStatus(query.state.error, 404),
  })

/** Everything that lists people. */
function useReloadPeople() {
  const client = useQueryClient()
  return () => {
    for (const key of ['team', 'ticket-people', 'ticket-filters', 'member-choices', 'tickets', 'ticket'])
      void client.invalidateQueries({ queryKey: [key] })
  }
}

// The body holds a password: sent once (no retry, not even after a stale token), and dropped from memory afterwards.
export function useAddMember() {
  const reload = useReloadPeople()
  return useMutation({
    mutationFn: (body: NewMember) => api<Member>('POST', '/team/', body, { retry: false }),
    onSuccess: reload,
    gcTime: 0,
  })
}

export function useEditMember(id: number) {
  const client = useQueryClient()
  const reload = useReloadPeople()
  return useMutation({
    mutationFn: (body: MemberChanges) => api<Member>('PATCH', `/team/${id}/`, body),
    onSuccess: (member) => {
      if (member.is_you) void client.invalidateQueries({ queryKey: SESSION_KEY }) // your own role or name
    },
    onSettled: () => {
      reload()
      return client.invalidateQueries({ queryKey: ['member', id] })
    },
  })
}

export function useRemoveMember() {
  const reload = useReloadPeople()
  return useMutation({ mutationFn: (id: number) => api<void>('DELETE', `/team/${id}/`), onSuccess: reload })
}

/** Call after leaving the member's page, so it does not ask for someone who is gone. */
export function useForgetMember() {
  const client = useQueryClient()
  return (id: number) => client.removeQueries({ queryKey: ['member', id] })
}
