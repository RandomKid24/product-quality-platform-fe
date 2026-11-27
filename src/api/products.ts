import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api, isStatus } from './client'
import type { Named } from './tickets'

export interface ProductItem {
  id: number
  key: string
  name: string
  icon: string
  description: string
  health: 'healthy' | 'warning' | 'critical'
  open_errors: number
  open_tickets: number
  /** Open tickets untouched for 7 days. */
  stale_tickets: number
  avg_score: number | null
}
export interface ProductRow extends ProductItem { version_count: number; errors_this_week: number; daily_errors: number[] }
export interface ProductList {
  results: ProductRow[]
  /** Every product the person can open, whatever the search. */
  summary: { products: number; open_errors: number; open_tickets: number; attention: number }
  count: number
  page: number
  pages: number
}
export interface ProductDetail extends ProductItem {
  default_environment: string
  /** A code with no label in the API, so it is not shown (API_REQUESTS item 14). */
  stage: string
  start_date: string | null
  end_date: string | null
  lead: Named | null
  survey_count: number
  rule_count: number
  versions: { id: number; version: string; released_at: string | null; is_current: boolean }[]
  milestones: { id: number; name: string; description: string; target_date: string; status: string }[]
}

export const PRODUCT_FILTER_KEYS = ['q']
export const PRODUCT_PARAMS = ['q', 'sort', 'page', 'per_page']

export const useProducts = (query: string) =>
  useQuery({ queryKey: ['products', query], queryFn: () => api<ProductList>('GET', `/products/${query}`), placeholderData: keepPreviousData })

export const useProduct = (id: number) =>
  useQuery({
    queryKey: ['product', id],
    queryFn: () => api<ProductDetail>('GET', `/products/${id}/`),
    refetchOnWindowFocus: (query) => !isStatus(query.state.error, 404),
  })
