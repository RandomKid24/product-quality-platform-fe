import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from './client'
import { useThenRefreshBell } from './inbox'
import type { Named, Ticket } from './tickets'

export interface Attendance {
  check_in: string | null
  check_out: string | null
  today_minutes: number
  is_weekly_off: boolean
  on_leave_today: boolean
  month_label: string
  present_days: number
  worked_minutes: number
  early_line: string
  on_time_streak: number
}
export interface Day { label: string; hours: string; percent: number; met: boolean; today: boolean; future: boolean }
export interface LeaveBalance { policy: string; is_unlimited: boolean; used: string; remaining: string; limit: string; remaining_percent: number | null; has_pending: boolean }
export interface ErrorPulse {
  week: number
  delta: number
  new_week: number
  new_delta: number
  regressed: number
  daily: number[]
  noisiest: { id: number; title: string; product: Named; this_week: number }[]
}
export interface TeamPerson {
  id: number
  name: string
  state: 'in' | 'out' | 'leave' | 'not_in' | 'off'
  late_minutes: number
  check_in: string | null
  check_out: string | null
  leave: { policy: string; status: string; is_half_day: boolean; start_date: string; end_date: string } | null
}
export interface AdminHome {
  open_errors: number
  open_tickets: number
  approvals: { count: number; items: { kind: 'leave' | 'correction'; id: number; who: Named; date: string; detail: string; can_decide: boolean }[] }
  team_today: { counts: { working: number; done: number; leave: number; not_in: number; late: number }; people: TeamPerson[] }
  activity: { id: number; event_type: string; title: string; actor: Named | null; created_at: string; target: { type: 'ticket' | 'error'; id: number } | null }[]
}
export interface HomeData {
  date: string
  attendance: Attendance
  dsr_today: { logged: string; basis: string; basis_word: string; percent: number; state: 'ok' | 'mid' | 'low' }
  dsr_nudge: boolean
  week: { total: string; target: string; days: Day[] }
  my_tickets: Ticket[]
  my_ticket_count: number
  due_soon: Ticket[]
  leave_balances: LeaveBalance[]
  pending_leave: number
  error_pulse: ErrorPulse
  milestones: string[]
  /** The same all day for one person. */
  quote: string
  /** Lines to greet with, by time of day. */
  greetings: Record<'morning' | 'afternoon' | 'evening' | 'night', string[]>
  /** Owners and admins only. */
  admin: AdminHome | null
}

/** "Show another line": a different one from `current`. */
export const useAnotherQuote = () => useMutation({ mutationFn: (current: string) => api<{ quote: string }>('GET', `/home/quote/?current=${encodeURIComponent(current)}`) })

export function useHome() {
  return useQuery({ queryKey: ['home'], queryFn: useThenRefreshBell<HomeData>('/home/') })
}
