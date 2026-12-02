import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

export interface Person { id: number; name: string }
export type Frequency = 'daily' | 'weekdays' | 'weekly' | 'monthly'
export interface Reminder {
  id: number
  title: string
  note: string
  frequency: Frequency
  /** 0 Monday to 6 Sunday, for weekly. */
  weekday: number | null
  day_of_month: number | null
  /** Office time, "HH:MM". */
  time: string
  active: boolean
  created_by: Person
  recipients: Person[]
  can_edit: boolean
}
export interface ReminderList { reminders: Reminder[]; people: Person[] }
export interface ReminderInput {
  title: string
  note: string
  frequency: Frequency
  weekday: number | null
  day_of_month: number | null
  time: string
  active: boolean
  recipient_ids: number[]
}

export const useReminders = () => useQuery({ queryKey: ['reminders'], queryFn: () => api<ReminderList>('GET', '/reminders/') })

/** Every answer is the whole list again, so the page never drifts from the server. */
function useChange<Send>(send: (value: Send) => Promise<ReminderList>) {
  const client = useQueryClient()
  return useMutation({ mutationFn: send, onSuccess: (list) => client.setQueryData(['reminders'], list) })
}

export const useAddReminder = () => useChange((body: ReminderInput) => api<ReminderList>('POST', '/reminders/', body, { retry: false }))
export const useEditReminder = (id: number) => useChange((body: Partial<ReminderInput>) => api<ReminderList>('PATCH', `/reminders/${id}/`, body))
export const useDeleteReminder = (id: number) => useChange(() => api<ReminderList>('DELETE', `/reminders/${id}/`))
