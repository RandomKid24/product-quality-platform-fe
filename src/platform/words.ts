import type { AppUser, AppUserStatus, DailyCount } from '@/api/platform'
import { formatDate } from '@/lib/format'

export const PROVIDER: Record<AppUser['auth_provider'], string> = { password: 'Email and password', google: 'Google', apple: 'Apple' }
export const STATUS: Record<AppUserStatus, string> = { active: 'Active', revoked: 'Revoked', deleted: 'Deleted' }

/** A day's figures for the chart: dates without the year. */
export const chartDays = (series: DailyCount[]) => series.map((d) => formatDate(d.day).replace(/ \d{4}$/, ''))

export const percent = (rate: number | null) => (rate === null ? 'Not reported' : `${rate}%`)
/** Confidence is 0 to 1. */
export const confidence = (value: number | null) => (value === null ? 'Not reported' : value.toFixed(2))
