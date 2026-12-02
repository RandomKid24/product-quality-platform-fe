import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, BASE } from './client'
import type { Named } from './tickets'

export interface Shift {
  start_time: string
  end_time: string
  break_minutes: number
  /** The length of a full day, less the break. */
  worked_minutes_per_day: number
  weekly_off_days: number[] // Monday is 0
}
export interface AttendanceRecord {
  id: number
  date: string
  check_in: string | null
  check_out: string | null
  notes: string
  is_edited: boolean
  is_open: boolean
  /** A forgotten check-out from an earlier day. */
  is_stale: boolean
  worked_minutes: number
  late_minutes: number
  late_band: string // on_time, minor, major or half_day
}
export interface Correction {
  id: number
  user: Named
  date: string
  requested_check_in: string | null
  requested_check_out: string | null
  clear_check_out: boolean
  original_check_in: string | null
  original_check_out: string | null
  reason: string
  status: 'pending' | 'approved' | 'rejected' | 'cancelled'
  decided_by: Named | null
  decided_at: string | null
  decision_note: string
  created_at: string
  can_decide: boolean
  can_cancel: boolean
}
export interface MyAttendance {
  month: string
  person: Named
  shift: Shift
  today: AttendanceRecord | null
  can_punch: boolean
  is_off_today: boolean
  day_ends_at: string | null
  missing_checkouts: { id: number; date: string }[]
  records: AttendanceRecord[]
  summary: {
    total: string
    average: string
    present_days: number
    counts: Record<string, number>
    cells: { day: number; state: string; pct: number; is_today: boolean; title: string }[]
    leading_blanks: number
  }
  week: { date: string; minutes: number; formatted: string; pct: number; is_today: boolean; state: string }[]
  week_total: string
  corrections: Correction[]
}
export interface PunchResult { action: string; message: string; today: AttendanceRecord }
export interface TeamDay {
  date: string
  is_today: boolean
  is_off_day: boolean
  holiday: string
  rows: { person: Named; role: string; state: string; record: AttendanceRecord | null; net: string; progress: number }[]
  shift: Shift
}
export interface TeamCell { date: string; state: string; minutes: number; late_minutes: number; late_band: string | null; holiday: string; record: AttendanceRecord | null }
export interface TeamWeek {
  monday: string
  days: { date: string; off: boolean }[]
  rows: { person: Named; role: string; days: TeamCell[]; total_minutes: number; late_days: number; leave_days: number }[]
}
interface DayCounts { present_days: number; absent_days: number; leave_days: number; late_days: number; open_days: number; total: string }
export interface Timesheet { month: string; rows: (DayCounts & { person: Named; average: string })[]; total: string }
export interface GridDay {
  date: string
  is_off: boolean
  holiday: string | null
  is_today: boolean
  is_future: boolean
  on_leave: boolean
  record: AttendanceRecord | null
  net_minutes: number
  late_label: string | null
  is_unclosed: boolean
}
export interface MonthGrid extends DayCounts { month: string; person: Named; days: GridDay[] }
export interface CorrectionList { can_review: boolean; max_age_days: number; mine: Correction[]; pending: Correction[]; decided: Correction[] }
export interface CorrectionInput { date: string; check_in: string; check_out: string; out_next_day: boolean; clear_check_out?: boolean; reason: string }
/** Times are "YYYY-MM-DDTHH:MM" office time. On a change, a blank time clears it. */
export interface RecordInput { check_in?: string; check_out?: string; notes?: string }

const useRead = <T,>(key: unknown[], path: string, enabled = true) =>
  useQuery({ queryKey: ['attendance', ...key], queryFn: () => api<T>('GET', path), placeholderData: keepPreviousData, enabled })

export const useMyAttendance = (query: string) => useRead<MyAttendance>(['mine', query], `/attendance/me/${query}`)
export const useTeamDay = (query: string, enabled = true) => useRead<TeamDay>(['team', query], `/attendance/team/${query}`, enabled)
export const useTeamWeek = (query: string, enabled = true) => useRead<TeamWeek>(['week', query], `/attendance/team/week/${query}`, enabled)
export const useTimesheet = (query: string) => useRead<Timesheet>(['timesheet', query], `/attendance/timesheet/${query}`)
export const useMonthGrid = (userId: number, query: string) => useRead<MonthGrid>(['grid', userId, query], `/attendance/timesheet/${userId}/${query}`)
export const useCorrections = () => useRead<CorrectionList>(['corrections'], '/attendance/corrections/')
/** Read fresh each time it is opened, so an edit never starts from old times. */
export const useRecord = (id: number) =>
  useQuery({ queryKey: ['attendance', 'record', id], queryFn: () => api<AttendanceRecord>('GET', `/attendance/records/${id}/`), gcTime: 0 })
export const timesheetCsvUrl = (query: string) => `${BASE}/attendance/timesheet/${query}${query ? '&' : '?'}export=csv`

/** Attendance changes also move Home, DSR targets, leave, pay and the bell. Reload also after a failure (409). */
function useChange<Send, Back>(send: (value: Send) => Promise<Back>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: send,
    onSettled: () => {
      for (const key of ['home', 'dsr', 'leave', 'payroll', 'notifications']) void client.invalidateQueries({ queryKey: [key] })
      return client.invalidateQueries({ queryKey: ['attendance'] })
    },
  })
}

export const usePunch = () => useChange((notes: string) => api<PunchResult>('POST', '/attendance/punch/', notes ? { notes } : {}))
export const useAskCorrection = () => useChange((body: CorrectionInput) => api<Correction>('POST', '/attendance/corrections/', body))
export const useCancelCorrection = () => useChange((id: number) => api<Correction>('POST', `/attendance/corrections/${id}/cancel/`))
export const useDecideCorrection = () =>
  useChange(({ id, verdict, note }: { id: number; verdict: 'approve' | 'reject'; note: string }) =>
    api<Correction>('POST', `/attendance/corrections/${id}/${verdict}/`, note ? { note } : {}))
export const useAddRecord = () => useChange((body: RecordInput & { user_id: number; date: string }) => api<AttendanceRecord>('POST', '/attendance/records/', body))
export const useEditRecord = (id: number) => useChange((body: RecordInput) => api<AttendanceRecord>('PATCH', `/attendance/records/${id}/`, body))
export const useWeeklyOff = () => useChange((days: number[]) => api<{ days: number[]; label: string }>('PUT', '/attendance/weekly-off/', { days }))
