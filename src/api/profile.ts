import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import { SESSION_KEY } from './queryClient'
import type { Session } from './session'

export interface Profile {
  id: number
  username: string
  name: string
  first_name: string
  last_name: string
  email: string
  discord_id: string
  role: string
  joined_at: string | null
  last_login: string | null
  /** Values are ready to show, such as "3" or "2h 30m". */
  stats: { label: string; value: string }[]
  recent: { id: number; event_type: string; title: string; created_at: string }[]
  on_time_streak: number
  milestones: string[]
}
export type ProfileEdit = Partial<Pick<Profile, 'first_name' | 'last_name' | 'email' | 'discord_id'>>
export interface Switch { kind: string; label: string; enabled: boolean; locked: boolean }
export interface ConnectedApp {
  id: number
  name: string
  signed_in_at: string
  last_used_at: string | null
  last_used_ip: string | null
  expires_at: string | null
}

export const useProfile = () => useQuery({ queryKey: ['profile'], queryFn: () => api<Profile>('GET', '/profile/') })

export function useSaveProfile() {
  const client = useQueryClient()
  return useMutation({
    /** Send only what changed. */
    mutationFn: (changes: ProfileEdit) => api<Profile>('PATCH', '/profile/', changes),
    onSuccess: (profile) => {
      client.setQueryData(['profile'], profile)
      // The account menu shows these. Copied over, so the session is not asked for again.
      client.setQueryData<Session>(SESSION_KEY, (s) => s && { ...s, user: { ...s.user, name: profile.name, email: profile.email } })
    },
  })
}

export const useSwitches = () =>
  useQuery({ queryKey: ['profile-switches'], queryFn: () => api<{ kinds: Switch[] }>('GET', '/profile/notifications/') })

/** While it runs the screen shows what was asked for; if it fails, the stored state shows again by itself. */
export function useSetSwitch() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: { kind: string; enabled: boolean }) => api<{ kinds: Switch[] }>('POST', '/profile/notifications/', body),
    onSuccess: (data, { kind }) => {
      // Only this switch is copied: another one may still be on its way.
      const saved = data.kinds.find((k) => k.kind === kind)
      client.setQueryData<{ kinds: Switch[] }>(['profile-switches'], (old) => old && { kinds: old.kinds.map((k) => (k.kind === kind && saved ? saved : k)) })
    },
  })
}

export const useConnectedApps = () =>
  useQuery({ queryKey: ['profile-apps'], queryFn: () => api<{ apps: ConnectedApp[] }>('GET', '/profile/apps/') })

export function useSignOutApp() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api<void>('DELETE', `/profile/apps/${id}/`),
    onSettled: () => client.invalidateQueries({ queryKey: ['profile-apps'] }),
  })
}
