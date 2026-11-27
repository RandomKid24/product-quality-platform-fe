import { formatDate, formatTime, toIndiaInput } from '@/lib/format'

/** A time on `day`, in office time. When it falls on another day, the date is said too. */
export const officeTime = (day: string, iso: string) =>
  toIndiaInput(iso).slice(0, 10) === day ? formatTime(iso) : `${formatTime(iso)} on ${formatDate(iso)}`

export function officeTimes(day: string, checkIn: string | null, checkOut: string | null) {
  if (!checkIn && !checkOut) return 'no punch'
  return `in ${checkIn ? officeTime(day, checkIn) : 'not set'}, out ${checkOut ? officeTime(day, checkOut) : 'not set'}`
}

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const weekdayList = (days: number[]) => days.map((d) => WEEKDAYS[d]).join(', ') || 'none'

const NAMES = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', weekday: 'short' })
/** "Mon" for a calendar date such as "2026-11-02". */
export const weekdayOf = (day: string) => NAMES.format(new Date(day))

/** The server's codes for a day or a person, in words. */
export const STATE_WORDS: Record<string, string> = {
  clock: 'Working', done: 'Done', stale: 'No check-out', leave: 'On leave', holiday: 'Holiday', off: 'Weekly off', absent: 'Not in',
  worked: 'Worked', open: 'On the clock', future: 'Not yet', weekend: 'Weekly off', none: 'No punch',
  full: 'Full day', part: 'Short day', rest: 'Day off',
}
export const stateWord = (state: string) => STATE_WORDS[state] ?? state

/** Owners and admins see the team. This only picks what to show; the server still answers 403. */
export const isManager = (role: string | undefined) => role === 'owner' || role === 'admin'
