import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, BASE, isStatus } from './client'
import type { Named } from './tickets'

export interface Expense {
  id: number
  /** Rupees, as text. */
  amount: string
  date: string
  category: string
  category_other: string
  label: string
  note: string
  paid_by: Named
  /** The next payslip will repay it. */
  to_salary: boolean
  /** Paid back by hand. */
  repaid_on: string | null
  /** On a payslip: nothing about it can change. */
  on_payslip: boolean
  comment_count: number
}
export interface Ledger {
  month: string
  period_label: string
  /** At most 200, in the order of `sort`: `-date` (newest first, the default) or `date`. */
  results: Expense[]
  count: number
  limited: boolean
  /** Of everything matching, not only the rows sent. */
  total: string
  by_person: { person: Named; total: string; can_add: boolean }[]
  by_category: { name: string; total: string }[]
  /** Cycles that still owe someone, whatever the filters. */
  to_pay: { month: string; label: string; count: number; total: string }[]
  months: { month: string; label: string }[]
  people: Named[]
}
export interface ExpenseComment { id: number; author: Named | null; body: string; created_at: string; can_delete: boolean }
export interface ExpenseDetail { expense: Expense; comments: ExpenseComment[] }
export interface ExpenseInput { amount: string; paid_by: number; date: string; category: string; category_other: string; note: string }
export interface SalaryAll { paid_by: number; mode: 'salary' | 'direct'; month: string; category: string; q: string }

export const EXPENSE_FILTER_KEYS = ['category', 'paid_by', 'q']
export const EXPENSE_PARAMS = ['month', ...EXPENSE_FILTER_KEYS, 'sort']

export const useLedger = (query: string) =>
  useQuery({ queryKey: ['expenses', query], queryFn: () => api<Ledger>('GET', `/expenses/${query}`), placeholderData: keepPreviousData })
export const expensesCsvUrl = (query: string) => `${BASE}/expenses/export/${query}`
export const useExpense = (id: number) =>
  useQuery({
    queryKey: ['expense', id],
    queryFn: () => api<ExpenseDetail>('GET', `/expenses/${id}/`),
    refetchOnWindowFocus: (query) => !isStatus(query.state.error, 404),
  })

/** Every change reloads the list and the open expense, also after a failure: a 409 means it is now frozen. */
function useExpenseMutation<Send, Back>(send: (value: Send) => Promise<Back>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: send,
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ['expense'] })
      return client.invalidateQueries({ queryKey: ['expenses'] })
    },
  })
}

export const useAddExpense = () => useExpenseMutation((body: ExpenseInput) => api<Expense>('POST', '/expenses/', body))
export const useEditExpense = (id: number) => useExpenseMutation((body: Partial<ExpenseInput>) => api<Expense>('PATCH', `/expenses/${id}/`, body))
/** These two set the value; they do not flip it. */
export const useSetSalary = (id: number) => useExpenseMutation((to_salary: boolean) => api<Expense>('POST', `/expenses/${id}/salary/`, { to_salary }))
export const useSetRepaid = (id: number) => useExpenseMutation((repaid: boolean) => api<Expense>('POST', `/expenses/${id}/repaid/`, { repaid }))
export const useAddComment = (id: number) => useExpenseMutation((body: string) => api<ExpenseDetail>('POST', `/expenses/${id}/comments/`, { body }))
export const useDeleteComment = (id: number) => useExpenseMutation((comment: number) => api<void>('DELETE', `/expenses/${id}/comments/${comment}/`))
export const useSalaryAll = () => useExpenseMutation((body: SalaryAll) => api<{ count: number }>('POST', '/expenses/salary-all/', body))

export function useDeleteExpense() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api<void>('DELETE', `/expenses/${id}/`),
    onSettled: () => client.invalidateQueries({ queryKey: ['expenses'] }),
  })
}
/** Call after leaving the expense's page, so it does not ask for one that is gone. */
export function useForgetExpense() {
  const client = useQueryClient()
  return (id: number) => client.removeQueries({ queryKey: ['expense', id] })
}
