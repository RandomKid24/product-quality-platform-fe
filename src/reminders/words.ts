import type { Reminder } from '@/api/reminders'

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export const FREQUENCIES = [
  { value: 'daily', label: 'Every day' },
  { value: 'weekdays', label: 'Every weekday' },
  { value: 'weekly', label: 'Every week' },
  { value: 'monthly', label: 'Every month' },
]

const ordinal = (n: number) => `${n}${[11, 12, 13].includes(n % 100) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`

/** "10:00" as "10:00 am". */
export function clock(time: string) {
  const [h = 0, m = 0] = time.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}

/** "Every Monday at 10:00 am". */
export function when(r: Pick<Reminder, 'frequency' | 'weekday' | 'day_of_month' | 'time'>) {
  const at = clock(r.time)
  if (r.frequency === 'weekly') return `Every ${DAYS[r.weekday ?? 0]} at ${at}`
  if (r.frequency === 'monthly') return `On the ${ordinal(r.day_of_month ?? 1)} of every month at ${at}`
  return `${r.frequency === 'weekdays' ? 'Every weekday' : 'Every day'} at ${at}`
}
