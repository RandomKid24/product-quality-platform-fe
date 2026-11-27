import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, BASE } from './client'
import type { Named } from './tickets'

// Money and day counts are decimal text. They are shown as sent: pay is worked out by the server only.
export interface RunItem {
  id: number
  period_start: string
  period_end: string
  label: string
  working_days: number
  is_locked: boolean
  generated_at: string
  total_gross: string
  total_deduction: string
}
export interface Cycle { month: string; label: string; range: string; start: string; end: string; status: string }
export interface LateEvent { date: string; day_label?: string; check_in?: string; shift_start?: string; rule?: string; late_minutes?: number; band?: string; amount?: string; currency?: string; reason?: string }
export interface PayRow {
  currency: string
  daily_rate: string
  working_days: number
  paid_leave_days: string
  unpaid_leave_days: string
  payable_days: string
  late_half_days: string
  late_penalty: string
  deduction: string
  /** Expenses repaid. Already inside gross. */
  reimbursement: string
  gross: string
}
export interface Payslip extends PayRow {
  id: number
  user: Named
  run: RunItem
  half_day_value: string
  /** `amount` already reads like "INR 1,200". */
  reimbursements: { what: string; date: string; amount: string }[]
  calc: {
    monthly: string | null
    cycle_days: number | null
    paid_days: string | null
    joined_on: string | null
    late_days: string
    late_count: string
    earned: string
    cash: string
    back: string
    /** Already formatted, when the charges were more than the pay. */
    uncapped: string | null
    events: LateEvent[]
  }
}
export type RunSlip = Payslip & { stale: boolean; gross_now: string | null }
export interface RunList { results: RunItem[]; current_start: string; current_end: string; has_current_run: boolean; cycles: Cycle[] }
export interface RunDetail { run: RunItem; payslips: RunSlip[]; stale_count: number }
export interface Preview {
  month: string
  period_start: string
  period_end: string
  working_days: number
  run_id: number | null
  run_locked: boolean
  rows: (PayRow & { person: Named; pay_days: number; joined_on: string | null })[]
  total_gross: string
  total_deduction: string
  total_repaid: string
  cycles: Cycle[]
}
export interface MyPayslips { on_payroll: boolean; cycle_start: string; cycle_end: string; results: Payslip[] }
export interface Holiday { id: number; date: string; name: string }
export interface HolidayList { results: Holiday[]; weekly_off_days: number[] }
export interface Salary { id: number; monthly_salary: string | null; daily_rate: string; currency: string; effective_from: string; is_on_payroll: boolean; notes: string }
export interface SalaryRow { person: Named; role: string; profile: Salary | null; history: Salary[]; estimate: { daily_rate: string; deduction: string; gross: string } | null }
export interface SalaryList { cycle_start: string; cycle_end: string; working_days: number; cycle_days: number; cycle_gross: string; rows: SalaryRow[] }
/** What is left out keeps its value. The same `effective_from` edits that rate; a new date adds a raise. */
export interface SalaryInput { user_id: number; effective_from: string; monthly_salary?: string; daily_rate?: string; currency?: string; is_on_payroll?: boolean; notes?: string }

const useRead = <T,>(key: unknown[], path: string) =>
  useQuery({ queryKey: ['payroll', ...key], queryFn: () => api<T>('GET', path), placeholderData: keepPreviousData })

export const useMyPayslips = () => useRead<MyPayslips>(['mine'], '/payroll/me/')
export const useRuns = () => useRead<RunList>(['runs'], '/payroll/runs/')
export const usePayPreview = (query: string) => useRead<Preview>(['preview', query], `/payroll/preview/${query}`)
export const useRun = (id: number) => useRead<RunDetail>(['run', id], `/payroll/runs/${id}/`)
export const usePayslip = (id: number, own: boolean) => useRead<Payslip>(['slip', own, id], `/payroll/${own ? 'me' : 'payslips'}/${id}/`)
export const useHolidays = () => useRead<HolidayList>(['holidays'], '/payroll/holidays/')
export const useSalaries = () => useRead<SalaryList>(['salaries'], '/payroll/profiles/')
export const runCsvUrl = (id: number) => `${BASE}/payroll/runs/${id}/?export=csv`

/** Pay changes also move expenses (frozen on a payslip), leave and attendance. Reload also after a failure (409). */
function useChange<Send, Back>(send: (value: Send) => Promise<Back>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: send,
    onSettled: () => {
      for (const key of ['home', 'expenses', 'leave', 'attendance', 'notifications']) void client.invalidateQueries({ queryKey: [key] })
      return client.invalidateQueries({ queryKey: ['payroll'] })
    },
  })
}

export const useGenerate = () => useChange((month: string) => api<RunDetail>('POST', '/payroll/runs/', { month }))
export const useLockRun = (id: number) => useChange((locked: boolean) => api<RunItem>('POST', `/payroll/runs/${id}/lock/`, { locked }))
export const useDeletePayslip = () => useChange((id: number) => api<void>('DELETE', `/payroll/payslips/${id}/`))
export const useAddHoliday = () => useChange((body: { date: string; name: string }) => api<Holiday>('POST', '/payroll/holidays/', body))
export const useDeleteHoliday = () => useChange((id: number) => api<void>('DELETE', `/payroll/holidays/${id}/`))
export const useSaveSalary = () => useChange((body: SalaryInput) => api<Salary>('POST', '/payroll/profiles/', body))
