import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, BASE } from './client'
import { PRIVATE_KEY } from './queryClient'

// App users, saved cards, scan quality and email settings: the whole install, for the main company's admins.
// Shapes as returned by the backend: apps/webapi/cardsnap.py and mail.py (GET /api/web/v1/schema/).

/**
 * Private data. Nothing is kept once its screen is closed, and nothing asks again on its own: every look at saved
 * cards is written to an access log, so a request must always mean that the person opened something.
 */
const PRIVATE = { gcTime: 0, staleTime: Infinity, refetchOnWindowFocus: false, refetchOnReconnect: false, retry: false } as const

export type AppUserStatus = 'active' | 'revoked' | 'deleted'
export interface AppUser {
  id: string
  email: string
  name: string
  avatar_url: string
  auth_provider: 'password' | 'google' | 'apple'
  status: AppUserStatus
  email_verified: boolean
  created_at: string
  last_login_at: string | null
  revoked_at: string | null
  revoked_reason: string
  deleted_at: string | null
  cloud_backup_enabled: boolean
  cloud_consent_at: string | null
  cloud_consent_version: number | null
  cloud_consent_off_at: string | null
}
export interface DailyCount { day: string; n: number; pct: number }
export interface AppUserStats {
  total: number; active_7: number; active_30: number; new_today: number; new_week: number; new_month: number
  google: number; password: number; revoked: number; google_pct: number; series: DailyCount[]
}
interface Paged { count: number; page: number; pages: number }
export interface AppUserList extends Paged { results: AppUser[]; stats: AppUserStats }
export interface AppUserDetail {
  user: AppUser
  sessions: { created_at: string; expires_at: string; device_info: string }[]
  events: { event: string; ip: string | null; user_agent: string; created_at: string }[]
  card_count: number
}
export type UserAction = 'revoke' | 'restore' | 'logout' | 'delete' | 'purge'

export interface CardOwner { id: string; email: string; name: string }
export interface Card {
  id: string; owner: CardOwner | null; name: string; company: string; designation: string
  phones: string[]; emails: string[]; exhibition_name: string; scan_count: number; updated_at: string
}
export interface CardDetail extends Card {
  website: string; address: string; notes: string; linkedin_url: string; twitter_handle: string; tags: unknown[]
  is_favorite: boolean; created_at: string; created_at_client: string; updated_at_client: string; other_cards: number
}
export interface CardPerson extends CardOwner { cloud_backup_enabled: boolean; card_count: number; last_backup: string }
export interface Choice { value: string; label: string }
export interface CardList extends Paged {
  view: 'users' | 'cards'
  users: CardPerson[]
  cards: Card[]
  stats: { total: number; week: number; users_on: number }
  sort: string
  owners: Choice[]
  exhibitions: Choice[]
}

export interface QualityRow {
  field: string; label: string; scans: number; ok: number; edited: number; added: number; removed: number
  fixed_format: number; fixes: number
  /** A percent. null when the field was never reported. */
  fix_rate: number | null
  /** Average, 0 to 1. */
  confidence: number | null
}
export interface CompareRow { field: string; label: string; a: QualityRow; b: QualityRow; change: number | null; tone: 'good' | 'bad' | '' }
export interface ScanQuality {
  view: 'one' | 'compare'
  has_any: boolean
  versions: Choice[]
  version: string
  scans: number
  rate: number | null
  rows: QualityRow[]
  per_version: { app_version: string; n: number }[]
  a: string; b: string; a_scans: number; b_scans: number; a_rate: number | null; b_rate: number | null
  compare_rows: CompareRow[]
}

export interface EmailSettings {
  api_url: string
  mailbox_id: string
  from_address: string
  has_saved_key: boolean
  updated_at: string | null
  updated_by: string | null
  active: { api_url: string; mailbox_id: string; from_address: string; source: 'ui' | 'env' } | null
  problem: string
  sender_mismatch: boolean
  default_from: string
  stats: { today: number; week: number; month: number; total: number; failed: number; series: DailyCount[] }
  recent: { to_addrs: string; subject: string; status: 'sent' | 'failed'; error: string; created_at: string }[]
}
export interface EmailSettingsInput { api_url: string; mailbox_id: string; from_address: string; api_key: string }

/** The filters the server understands, in the order they are sent. */
export const USER_PARAMS = ['q', 'status', 'provider', 'from', 'to', 'sort', 'page', 'per_page'] as const
export const USER_FILTER_KEYS = ['q', 'status', 'provider', 'from', 'to']
export const CARD_PARAMS = ['view', 'q', 'user', 'exhibition', 'from', 'to', 'multi', 'sort', 'page', 'per_page'] as const
export const CARD_FILTER_KEYS = ['q', 'user', 'exhibition', 'from', 'to', 'multi']
export const QUALITY_PARAMS = ['view', 'version', 'a', 'b', 'from', 'to', 'mode', 'parser'] as const

// The files are plain links: the browser downloads them, so none of this is read or kept here.
export const userExportUrl = (query: string) => `${BASE}/app-users/export/${query}`
export const cardExportUrl = (query: string) => `${BASE}/app-users/cards/export/${query}`
export const qualityExportUrl = (query: string) => `${BASE}/app-users/scan-quality/export/${query}`

export const useAppUsers = (query: string) =>
  useQuery({ ...PRIVATE, queryKey: [PRIVATE_KEY, 'users', query], queryFn: () => api<AppUserList>('GET', `/app-users/${query}`), placeholderData: keepPreviousData })
export const useAppUser = (id: string) =>
  useQuery({ ...PRIVATE, queryKey: [PRIVATE_KEY, 'user', id], queryFn: () => api<AppUserDetail>('GET', `/app-users/${encodeURIComponent(id)}/`) })
/** Writes an access-log row. */
export const useCards = (query: string) =>
  useQuery({ ...PRIVATE, queryKey: [PRIVATE_KEY, 'cards', query], queryFn: () => api<CardList>('GET', `/app-users/cards/${query}`), placeholderData: keepPreviousData })
/** Writes an access-log row. */
export const useCard = (id: string) =>
  useQuery({ ...PRIVATE, queryKey: [PRIVATE_KEY, 'card', id], queryFn: () => api<CardDetail>('GET', `/app-users/cards/${encodeURIComponent(id)}/`) })
export const useScanQuality = (query: string) =>
  useQuery({ ...PRIVATE, queryKey: [PRIVATE_KEY, 'quality', query], queryFn: () => api<ScanQuality>('GET', `/app-users/scan-quality/${query}`), placeholderData: keepPreviousData })
export const useEmailSettings = () =>
  useQuery({ ...PRIVATE, queryKey: [PRIVATE_KEY, 'email'], queryFn: () => api<EmailSettings>('GET', '/settings/email/') })

export function useUserAction(id: string) {
  const client = useQueryClient()
  const key = [PRIVATE_KEY, 'user', id]
  return useMutation({
    // purge answers 204; the others answer with the user.
    mutationFn: ({ action, reason }: { action: UserAction; reason?: string }) =>
      api<AppUser | undefined>('POST', `/app-users/${encodeURIComponent(id)}/${action}/`, action === 'revoke' ? { reason: reason ?? '' } : {}),
    // After a purge the person is gone: asking again would only get "not found". Otherwise, 409 included, reload.
    onSettled: (_data, error, { action }) => (action === 'purge' && !error ? undefined : client.invalidateQueries({ queryKey: key })),
  })
}

/** The API key goes in and never comes back. The caller resets the mutation so it is not kept in memory. */
export function useSaveEmail() {
  const client = useQueryClient()
  return useMutation({
    gcTime: 0,
    mutationFn: (input: EmailSettingsInput) => api<EmailSettings>('PUT', '/settings/email/', input, { retry: false }),
    onSuccess: (settings) => void client.setQueryData([PRIVATE_KEY, 'email'], settings),
  })
}
export function useRemoveEmail() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => api<void>('DELETE', '/settings/email/'),
    onSettled: () => client.invalidateQueries({ queryKey: [PRIVATE_KEY, 'email'] }),
  })
}
/** Emails the signed-in person. No retry: each call sends another email. */
export function useTestEmail() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => api<{ message: string }>('POST', '/settings/email/test/', undefined, { retry: false }),
    // The log and the figures change whether it was sent or not.
    onSettled: () => client.invalidateQueries({ queryKey: [PRIVATE_KEY, 'email'] }),
  })
}
