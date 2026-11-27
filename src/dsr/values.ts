import { z } from 'zod'
import type { EntryInput } from '@/api/dsr'
import type { Named } from '@/api/tickets'

export const NONE = 'none'
export const schema = z.object({
  task_name: z.string().trim().min(1, 'Say what you worked on.'),
  hours: z.string().trim().min(1, 'Enter the time, like 1h 30m.'),
  product: z.string(),
  category: z.string(),
  status: z.string(),
  notes: z.string(),
})
export type EntryValues = z.infer<typeof schema>

export const BLANK: EntryValues = { task_name: '', hours: '', product: NONE, category: 'ticket', status: 'completed', notes: '' }
export const valuesOf = (e: { task_name: string; hours_spent: string; product: Named | null; category: string; status: string; notes: string }): EntryValues => ({
  task_name: e.task_name, hours: e.hours_spent, product: e.product ? String(e.product.id) : NONE,
  category: e.category, status: e.status, notes: e.notes,
})
export const inputOf = (v: EntryValues): EntryInput => ({ ...v, product: v.product === NONE ? null : Number(v.product) })
