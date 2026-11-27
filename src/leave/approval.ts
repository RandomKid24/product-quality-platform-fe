import type { Approval, QueueItem } from '@/api/leave'

export interface Values { start_date: string; end_date: string; is_half_day: boolean; split_mode: string; paid_days: string; unpaid_days: string; note: string }
export const NAMES = ['start_date', 'end_date', 'is_half_day', 'split_mode', 'paid_days', 'unpaid_days', 'note']

/** Only what differs from the request. Nothing at all approves it as asked, with the automatic split. */
export function approvalOf(v: Values, item: QueueItem): Approval {
  const end = v.is_half_day ? v.start_date : v.end_date
  const moved = v.start_date !== item.start_date || end !== item.end_date || v.is_half_day !== item.is_half_day
  return {
    ...(moved ? { start_date: v.start_date, end_date: end, is_half_day: v.is_half_day } : {}),
    ...(v.split_mode === 'manual' ? { split_mode: 'manual' as const, paid_days: v.paid_days.trim(), unpaid_days: v.unpaid_days.trim() } : {}),
    ...(v.note.trim() ? { note: v.note.trim() } : {}),
  }
}
