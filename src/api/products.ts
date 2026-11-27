import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, isStatus } from './client'
import type { Role } from './session'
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
  /** What this person may do with this product. Anyone who can open it may also change its releases and milestones. */
  permissions: { can_manage: boolean; can_manage_keys: boolean; can_work: boolean }
  default_environment: string
  /** A code; its label is in meta project_stages. */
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

/** After a change, every screen that shows products or their projects asks again. */
export function useRefreshProducts() {
  const client = useQueryClient()
  return () => Promise.all(['products', 'product', 'projects', 'project', 'dashboard', 'ticket-filters'].map((key) => client.invalidateQueries({ queryKey: [key] })))
}

/** One change to a product. Nothing here is retried by the query library; pass `once` to also stop the client's csrf retry. */
export function useProductChange<In, Out = void>(call: (input: In) => Promise<Out>) {
  const refresh = useRefreshProducts()
  return useMutation({ mutationFn: call, onSuccess: () => void refresh() })
}
export const once = { retry: false }

export interface ProductSettings {
  id: number; name: string; key: string; icon: string; description: string; default_environment: string
  /** Owners and admins only. */
  discord_webhook_url: string
}
export type ProductEdit = Partial<Omit<ProductSettings, 'id'>>

/** Holds the Discord webhook, so it is not kept after the form closes. */
export const useProductSettings = (id: number) =>
  useQuery({ queryKey: ['product-settings', id], queryFn: () => api<ProductSettings>('GET', `/products/${id}/settings/`), gcTime: 0, refetchOnWindowFocus: false })

export const useKeySuggestion = (name: string, product?: number) =>
  useQuery({
    queryKey: ['key-suggestion', name, product],
    queryFn: () => api<{ key: string }>('GET', `/products/key-suggestion/?${new URLSearchParams({ name, ...(product ? { product: String(product) } : {}) })}`),
    enabled: !!name,
    staleTime: 30_000,
  })

export const createProduct = (body: ProductEdit) => api<ProductSettings>('POST', '/products/', body, once)
export const saveProduct = (id: number, body: ProductEdit) => api<ProductSettings>('PATCH', `/products/${id}/`, body)
export const deleteProduct = (id: number) => api<void>('DELETE', `/products/${id}/`)

export const addVersion = (id: number, body: { version: string; is_current: boolean }) => api<unknown>('POST', `/products/${id}/versions/`, body, once)
export const deleteVersion = (id: number, version: number) => api<void>('DELETE', `/products/${id}/versions/${version}/`)
export const addMilestone = (id: number, body: { name: string; target_date: string; order?: number }) => api<unknown>('POST', `/products/${id}/milestones/`, body, once)
/** Moves one step each time it is called, so it is never sent twice. */
export const toggleMilestone = (milestone: number) => api<unknown>('POST', `/milestones/${milestone}/toggle/`, undefined, once)
export const deleteMilestone = (milestone: number) => api<void>('DELETE', `/milestones/${milestone}/`)

export interface AccessRow { person: Named; role: Role; has_access: boolean; always: boolean }
export const useAccess = (id: number) =>
  useQuery({ queryKey: ['product', id, 'access'], queryFn: () => api<{ results: AccessRow[] }>('GET', `/products/${id}/access/`) })
export const grantAccess = (id: number, user_id: number) => api<unknown>('POST', `/products/${id}/access/`, { user_id })
export const removeAccess = (id: number, user_id: number) => api<void>('DELETE', `/products/${id}/access/${user_id}/`)

export interface Hosting { server_id: number | null; server_path: string; servers: { id: number; name: string; host: string }[] }
export const useHosting = (id: number) =>
  useQuery({ queryKey: ['product', id, 'hosting'], queryFn: () => api<Hosting>('GET', `/products/${id}/hosting/`), refetchOnWindowFocus: false })
export const saveHosting = (id: number, body: { server_id?: number | null; server_path?: string }) => api<Hosting>('PATCH', `/products/${id}/hosting/`, body)

export interface ApiKey {
  id: number; name: string; prefix: string
  state: 'active' | 'expiring' | 'expired' | 'revoked'
  created_at: string; expires_at: string | null; revoked_at: string | null; last_used_at: string | null
}
/** `key` is the whole secret, sent once. Never put it in a query, storage or a log. */
export interface NewApiKey { key: string; api_key: ApiKey }
export type Grace = 'now' | '1d' | '7d'

export const useApiKeys = (id: number) =>
  useQuery({ queryKey: ['product', id, 'api-keys'], queryFn: () => api<{ results: ApiKey[] }>('GET', `/products/${id}/api-keys/`) })

/** Creating and rotating. The answer holds a secret: the caller takes it and calls reset() at once. */
export function useNewKey<In>(call: (input: In) => Promise<NewApiKey>) {
  const client = useQueryClient()
  return useMutation({ mutationFn: call, gcTime: 0, onSettled: () => void client.invalidateQueries({ queryKey: ['product'] }) })
}
export const createKey = (id: number, name: string) => api<NewApiKey>('POST', `/products/${id}/api-keys/`, { name }, once)
export const rotateKey = (key: number, grace: Grace) => api<NewApiKey>('POST', `/api-keys/${key}/rotate/`, { grace }, once)
export const revokeKey = (key: number) => api<ApiKey>('POST', `/api-keys/${key}/revoke/`)
