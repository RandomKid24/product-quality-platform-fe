import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { Named } from './tickets'

export interface Policy {
  id: number
  name: string
  is_paid: boolean
  color: string
  icon: string
  /** Paid days. Null: no limit. */
  max_days_per_year: string | null
  max_days_per_month: string | null
  max_consecutive_days: string | null
}
export interface Balance { policy: Policy; limit: string | null; approved: string; pending: string; remaining: string | null }
export interface LeaveItem {
  id: number
  user: Named
  policy: Named
  start_date: string
  end_date: string
  is_half_day: boolean
  days: string
  paid_days: string
  unpaid_days: string
  split_mode: 'auto' | 'manual'
  status: 'pending' | 'approved' | 'rejected' | 'cancelled'
  reason: string
  decided_by: Named | null
  decided_at: string | null
  decision_note: string
  created_at: string
}
export interface MyLeave { year: number; can_approve: boolean; balances: Balance[]; requests: LeaveItem[] }
export interface QueueItem extends LeaveItem {
  /** Pending only: the split worked out now. */
  auto: { paid: string; unpaid: string; reasons: string[] } | null
  clash_people: string[]
  clash_text: string
}
export interface Queue { results: QueueItem[]; counts: Record<string, number>; count: number; page: number; pages: number }
export interface Preview { days: string; paid: string; unpaid: string; reasons: string[]; clash_people: string[]; clash_text: string }
export interface Application { policy_id: string; start_date: string; end_date: string; is_half_day: boolean; reason: string }
export interface Approval { start_date?: string; end_date?: string; is_half_day?: boolean; split_mode?: 'manual'; paid_days?: string; unpaid_days?: string; note?: string }
export interface CalendarDay {
  date: string
  in_month: boolean
  is_today: boolean
  is_weekend: boolean
  holiday: string
  off_count: number
  entries: { user_id: number; name: string; status: string; half: boolean; policy: string }[]
}
export interface LeaveCalendar { month: string; show_types: boolean; team: number; weeks: CalendarDay[][] }
export type PolicyInput = Pick<Policy, 'name' | 'is_paid' | 'max_days_per_year' | 'max_days_per_month' | 'max_consecutive_days'>

export const useMyLeave = (query = '') =>
  useQuery({ queryKey: ['leave', 'mine', query], queryFn: () => api<MyLeave>('GET', `/leave/${query}`), placeholderData: keepPreviousData })
export const useLeaveQueue = (query: string) =>
  useQuery({ queryKey: ['leave', 'queue', query], queryFn: () => api<Queue>('GET', `/leave/approvals/${query}`), placeholderData: keepPreviousData })
export const useLeaveCalendar = (query: string) =>
  useQuery({ queryKey: ['leave', 'calendar', query], queryFn: () => api<LeaveCalendar>('GET', `/leave/calendar/${query}`), placeholderData: keepPreviousData })
export const usePolicies = () => useQuery({ queryKey: ['leave', 'policies'], queryFn: () => api<{ results: Policy[] }>('GET', '/leave/policies/') })

/** What the dates would be charged. Nothing is saved. One query per input, so an old reply cannot win. */
export const usePreview = (body: Application | null) =>
  useQuery({
    queryKey: ['leave-preview', body],
    queryFn: () => api<Preview>('POST', '/leave/preview/', body),
    enabled: !!body,
    retry: false,
    gcTime: 0,
  })

/** Every change reloads all leave screens and Home, also after a failure: a 409 means someone else got there first. */
function useLeaveMutation<Send, Back>(send: (value: Send) => Promise<Back>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: send,
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ['home'] })
      void client.invalidateQueries({ queryKey: ['notifications'] })
      return client.invalidateQueries({ queryKey: ['leave'] })
    },
  })
}

export const useApply = () => useLeaveMutation((body: Application) => api<LeaveItem>('POST', '/leave/', body))
export const useCancelLeave = () => useLeaveMutation((id: number) => api<LeaveItem>('POST', `/leave/${id}/cancel/`))
export const useApprove = () => useLeaveMutation(({ id, body }: { id: number; body: Approval }) => api<LeaveItem>('POST', `/leave/${id}/approve/`, body))
export const useReject = () => useLeaveMutation(({ id, note }: { id: number; note: string }) => api<LeaveItem>('POST', `/leave/${id}/reject/`, { note }))
export const useAddPolicy = () => useLeaveMutation((body: PolicyInput) => api<Policy>('POST', '/leave/policies/', body))
export const useEditPolicy = (id: number) => useLeaveMutation((body: Partial<PolicyInput>) => api<Policy>('PATCH', `/leave/policies/${id}/`, body))
