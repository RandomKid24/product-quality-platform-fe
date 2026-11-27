import type { LeaveItem } from '@/api/leave'
import { formatDate } from '@/lib/format'

/** Days arrive as text such as "1.0". */
export const days = (count: string) => `${count} ${Number(count) === 1 ? 'day' : 'days'}`

export const dateRange = (item: Pick<LeaveItem, 'start_date' | 'end_date' | 'is_half_day'>) =>
  item.start_date === item.end_date
    ? `${formatDate(item.start_date)}${item.is_half_day ? ', half day' : ''}`
    : `${formatDate(item.start_date)} to ${formatDate(item.end_date)}`
