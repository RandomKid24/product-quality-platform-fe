import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, BASE } from './client'
import type { Named } from './tickets'

export type Person = Named

export interface Entry {
  id: number
  date: string
  user: Person
  task_name: string
  product: Named | null
  ticket: { id: number; key: string } | null
  category: string
  status: string
  /** Hours as text, such as "1.50". You send `hours`. */
  hours_spent: string
  notes: string
  is_auto_logged: boolean
  unverified: boolean
  needs_time: boolean
  elapsed: string
  can_edit: boolean
}
export interface TodayWork { logged: string; basis: string; basis_word: string; left: string; percent: number; on_clock: boolean; no_punch: boolean }
export interface TeamDay { person: Person; total_hours: string; entries: number; completed: number }
export interface Sheet {
  date: string
  person: Person
  /** Whether you can add to this day. */
  can_edit: boolean
  locked_reason: string
  entries: Entry[]
  total_hours: string
  /** Ready to paste. Use as it is. */
  summary_text: string
  today_work: TodayWork | null
  /** Empty unless you are an owner or admin. */
  team: TeamDay[]
}
export interface Log {
  range: string
  start: string
  end: string
  days: { date: string; hours: string; entries: Entry[] }[]
  count: number
  completed: number
  total_hours: string
  summary_text: string
  truncated: boolean
}
export interface Suggestion { ticket_id: number; key: string; title: string; product: string; did: string; hours: string; category: string; status: string }

/** Whose sheet and which day. Left out means you, today. */
export interface Who { user_id?: number; date?: string }
export interface EntryInput { task_name: string; hours: string; product: number | null; category: string; status: string; notes: string }

export const useSheet = (query: string) =>
  useQuery({ queryKey: ['dsr', 'sheet', query], queryFn: () => api<Sheet>('GET', `/dsr/${query}`), placeholderData: keepPreviousData })
export const useLog = (query: string) =>
  useQuery({ queryKey: ['dsr', 'log', query], queryFn: () => api<Log>('GET', `/dsr/log/${query}`), placeholderData: keepPreviousData })
export const logCsvUrl = (query: string) => `${BASE}/dsr/log/${query ? `${query}&` : '?'}export=csv`
export const useSuggestions = (query: string, enabled: boolean) =>
  useQuery({ queryKey: ['dsr', 'suggestions', query], queryFn: () => api<{ suggestions: Suggestion[] }>('GET', `/dsr/suggestions/${query}`), enabled })

/** Every change reloads the sheet, the log, the suggestions and Home, also after a failure. */
function useDsrMutation<Send, Back>(send: (value: Send) => Promise<Back>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: send,
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ['home'] })
      return client.invalidateQueries({ queryKey: ['dsr'] })
    },
  })
}

export const useAddEntry = () => useDsrMutation((body: EntryInput & Who) => api<Entry>('POST', '/dsr/', body))
export const useEditEntry = (id: number) => useDsrMutation((body: Partial<EntryInput>) => api<Entry>('PATCH', `/dsr/${id}/`, body))
export const useDeleteEntry = () => useDsrMutation((id: number) => api<void>('DELETE', `/dsr/${id}/`))
export const useAddSuggestion = () => useDsrMutation((body: Who & { ticket_id: number; hours: string }) => api<Entry>('POST', '/dsr/suggestions/add/', body))
export const useAddAllSuggestions = () => useDsrMutation((body: Pick<Who, 'user_id'>) => api<{ added: number; message: string }>('POST', '/dsr/suggestions/add-all/', body))
