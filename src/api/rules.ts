import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, isStatus } from './client'
import { allPages } from './pages'
import type { Named } from './tickets'

export interface Rule {
  id: number
  name: string
  /** null: every product. */
  product: Named | null
  trigger_type: string
  /** Blank: any severity. */
  severity: string
  threshold_count: number
  window_minutes: number
  action: string
  assign_to: Named | null
  is_active: boolean
  last_triggered_at: string | null
  trigger_count: number
  created_at: string
}
export interface RuleLog {
  id: number
  rule: Named
  /** null if none was made or you cannot open it. */
  ticket: { id: number; key: string; title: string } | null
  matched_count: number
  action_taken: string
  created_at: string
}
export interface RuleList { results: Rule[]; recent_logs: RuleLog[]; count: number; page: number; pages: number }
export interface RuleBody {
  name: string
  product: number | null
  trigger_type: string
  severity: string
  threshold_count: number
  window_minutes: number
  action: string
  /** A user_id from team/. */
  assign_to: number | null
  is_active: boolean
}

export const RULE_PARAMS = ['q', 'trigger', 'active', 'sort', 'page', 'per_page'] as const
export const RULE_FILTER_KEYS = ['q', 'trigger', 'active']

export const useRules = (query: string) =>
  useQuery({ queryKey: ['rules', query], queryFn: () => api<RuleList>('GET', `/automation/rules/${query}`), placeholderData: keepPreviousData })

export const useRule = (id: number) =>
  useQuery({
    queryKey: ['rule', id],
    queryFn: () => api<Rule>('GET', `/automation/rules/${id}/`),
    refetchOnWindowFocus: (query) => !isStatus(query.state.error, 404),
    gcTime: 0, // the edit form starts from what the server has now, never from an old copy
  })

export const useProductChoices = () =>
  useQuery({ queryKey: ['product-choices'], queryFn: () => allPages<Named>('/products/') })

export const useMemberChoices = () =>
  useQuery({ queryKey: ['member-choices'], queryFn: () => allPages<{ user_id: number; name: string }>('/team/') })

export function useSaveRule(id?: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: Partial<RuleBody>) =>
      id === undefined ? api<Rule>('POST', '/automation/rules/', body) : api<Rule>('PATCH', `/automation/rules/${id}/`, body),
    onSuccess: () => void client.invalidateQueries({ queryKey: ['rules'] }),
  })
}

/** Stays pending until the list is fresh, so the switch shows the wanted state until the server's arrives. */
export function useToggleRule(id: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (is_active: boolean) => api<Rule>('POST', `/automation/rules/${id}/toggle/`, { is_active }),
    onSettled: () => client.invalidateQueries({ queryKey: ['rules'] }),
  })
}

export function useDeleteRule() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api<void>('DELETE', `/automation/rules/${id}/`),
    onSettled: () => client.invalidateQueries({ queryKey: ['rules'] }),
  })
}
