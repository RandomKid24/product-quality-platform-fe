// Push, presence and "What's new" (apps/webapi/system.py).
import { useQuery } from '@tanstack/react-query'
import { api } from './client'

export interface Release {
  tag: string; name: string; date: string | null; title: string; released: boolean
  /** The title, or "General updates". Two releases can share a tag and a date, so this tells them apart. */
  heading: string
  item_count: number
  /** The summary and each item are a little HTML that the server escaped. See src/layout/ReleaseItem.tsx. */
  summary: string
  sections: { name: string; label: string; slug: string; count: number; items: string[] }[]
}
export interface VersionInfo { version: string; latest_release: string | null; name: string; latest_release_date: string | null; has_unreleased: boolean; release_count: number }

export const useVersion = () =>
  useQuery({ queryKey: ['version'], queryFn: () => api<VersionInfo>('GET', '/version/'), staleTime: Infinity, throwOnError: false })

export const useChangelog = () =>
  useQuery({ queryKey: ['changelog'], queryFn: () => api<VersionInfo & { releases: Release[] }>('GET', '/changelog/'), staleTime: Infinity, throwOnError: false })

export const usePushKey = () =>
  useQuery({ queryKey: ['push-key'], queryFn: () => api<{ public_key: string }>('GET', '/notifications/push/'), staleTime: Infinity, throwOnError: false })
export const subscribePush = (subscription: PushSubscriptionJSON) => api<void>('POST', '/notifications/push/subscribe/', subscription)
export const unsubscribePush = (endpoint: string) => api<void>('POST', '/notifications/push/unsubscribe/', { endpoint })

export const sendBeat = (body: { tab: string; path: string; active: boolean }) => api<unknown>('POST', '/presence/beat/', body)
