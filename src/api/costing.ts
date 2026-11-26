// Estimates hold salaries typed in by hand. Every query here has gcTime 0, so nothing stays in memory after the
// screen is left. Never persist this data (no localStorage or sessionStorage) and never log it.
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, isStatus } from './client'

export interface PersonRow { name: string; role: string; /** Monthly. */ salary: string; time: string; unit: string; ai: boolean }
export interface OtherRow { name: string; amount: string }
/** What is typed. */
export interface EstimateInputs {
  name: string
  client_name: string
  quote_date: string | null
  dedicated_days: string
  client_days: string
  rent_monthly: string
  ai_per_person_month: string
  margin_percent: string
  margin_mode: string
  pitch_price: string
  actual_price: string
  people: PersonRow[]
  others: OtherRow[]
}
/** Every figure, worked out by the server. */
export interface Result {
  months: string
  hours_per_month: string
  hours_per_day: string
  mode: string
  people: (PersonRow & { rate: string; hours: string; cost: string })[]
  others: OtherRow[]
  ai_heads: number
  labour: string
  rent: string
  ai: string
  extra: string
  total: string
  price: string
  profit: string
  quoted: string
  quoted_profit: string
  quoted_margin: string
  quoted_vs_price: string
  shown_profit: string
  shown_margin: string
  has_pitch: boolean
  has_actual: boolean
  pitch?: string
  pitch_profit?: string
  pitch_margin?: string
  actual?: string
  actual_profit?: string
  actual_margin?: string
  actual_minus_quoted?: string
}
export interface Estimate { id: number; inputs: EstimateInputs; result: Result; updated_at: string }
export interface EstimateRow {
  id: number
  name: string
  client_name: string
  quote_date: string
  cost: string
  price: string
  profit: string
  margin: string
  actual: string | null
  actual_minus_quoted: string | null
}
/** The only thing safe to show a client. */
export interface Quote { name: string; client_name: string; quote_date: string; lines: { label: string; qty: string; amount: string }[]; price: string }

const notAfter404 = (query: { state: { error: Error | null } }) => !isStatus(query.state.error, 404)

export const useEstimates = () =>
  useQuery({ queryKey: ['estimates'], queryFn: () => api<{ results: EstimateRow[] }>('GET', '/costing/'), gcTime: 0 })

// Not refetched while being edited: that would not change the boxes, only the figures behind them.
export const useEstimate = (id: number) =>
  useQuery({ queryKey: ['estimate', id], queryFn: () => api<Estimate>('GET', `/costing/${id}/`), gcTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false })

export const useQuote = (id: number) =>
  useQuery({ queryKey: ['quote', id], queryFn: () => api<Quote>('GET', `/costing/${id}/quote/`), gcTime: 0, refetchOnWindowFocus: notAfter404 })

/** The live preview. `body` is JSON text: each one is its own query, so an older reply can never replace a newer one. */
export const usePreview = (body: string, enabled: boolean) =>
  useQuery({
    queryKey: ['estimate-preview', body],
    queryFn: () => api<Result>('POST', '/costing/calc/', JSON.parse(body)),
    enabled,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
  })

export function useSaveEstimate(id?: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: Partial<EstimateInputs>) =>
      id === undefined ? api<Estimate>('POST', '/costing/', body) : api<Estimate>('PATCH', `/costing/${id}/`, body),
    onSuccess: (saved) => {
      if (id !== undefined) client.setQueryData(['estimate', id], saved)
      void client.invalidateQueries({ queryKey: ['estimates'] })
    },
    gcTime: 0,
  })
}

export const useDuplicateEstimate = () => useMutation({ mutationFn: (id: number) => api<Estimate>('POST', `/costing/${id}/duplicate/`), gcTime: 0 })
export const useDeleteEstimate = () => useMutation({ mutationFn: (id: number) => api<void>('DELETE', `/costing/${id}/`) })
