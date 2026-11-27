// Shapes from GET /api/web/v1/schema/ (apps/webapi/dashboards.py).
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from './client'
import type { Named, Option } from './tickets'

export interface ActivityRow { id: number; event_type: string; title: string; description: string; actor: Named | null; created_at: string }
export interface ProductDashboard {
  product: Named
  total_errors: number; open_errors: number; resolved_errors: number
  errors_by_severity: { severity: string; count: number }[]
  error_status_breakdown: { status: string; count: number }[]
  /** The last 30 days. */
  errors_by_day: { date: string; count: number }[]
  total_tickets: number; open_tickets: number
  tickets_by_status: { status: string; count: number }[]
  ticket_burndown: { date: string; open: number }[]
  survey_count: number; total_responses: number; avg_score: number | null
  csat_by_day: { date: string; avg: number | null }[]
  /** Not real uptime (API_REQUESTS item 21), so it is not shown. */
  uptime_percentage: number
  recent_activity: ActivityRow[]
}
interface Counts { tickets_created: number; tickets_resolved: number; errors_captured: number; errors_resolved: number }
export interface Summary extends Counts {
  /** "mine" is only the person's own activity. */
  scope: 'company' | 'mine'
  start_date: string; end_date: string
  total_events: number
  kpis: { key: string; label: string; tone: string; value: number; before: number; pct: number | null; dir: 'up' | 'down' | 'flat' }[]
  resolution_rate: number | null
  error_fix_rate: number | null
  by_type: Record<string, number>
  tickets_status_changed: number; tickets_closed: number; tickets_in_progress: number; tickets_assigned: number
  errors_ignored: number; errors_investigated: number; feedback_received: number; survey_responses: number
  members_joined: number; members_removed: number; products_created: number; rules_created: number; api_keys_created: number
  products: (Counts & { product: Named; feedback: number })[]
  /** Empty for ranges over 92 days. */
  daily: (Counts & { date: string; tickets_closed: number; feedback: number; total: number })[]
  recent: ActivityRow[]
}
export interface Audit {
  results: ActivityRow[]
  /** The whole company, whatever the filters. */
  stats: { total: number; today: number; actors: number; security: number }
  members: Named[]
  event_types: Option[]
  count: number; page: number; pages: number
}

export const AUDIT_FILTER_KEYS = ['q', 'category', 'type', 'actor', 'preset', 'from', 'to']
export const AUDIT_PARAMS = [...AUDIT_FILTER_KEYS, 'page', 'per_page']

export const useProductDashboard = (id: number) =>
  useQuery({ queryKey: ['dashboard', id], queryFn: () => api<ProductDashboard>('GET', `/dashboards/product/${id}/`) })
export const useSummary = (query: string) =>
  useQuery({ queryKey: ['dashboard', 'summary', query], queryFn: () => api<Summary>('GET', `/dashboards/summary/${query}`), placeholderData: keepPreviousData })
export const useAudit = (query: string) =>
  useQuery({ queryKey: ['audit', query], queryFn: () => api<Audit>('GET', `/audit/${query}`), placeholderData: keepPreviousData })
