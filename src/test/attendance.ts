import { signedIn } from './session'

export const me = { id: signedIn.user.id, name: 'owner' }
export const dev = { id: 42, name: 'Dev Rao' }
export const shift = { start_time: '10:00:00', end_time: '19:00:00', break_minutes: 60, worked_minutes_per_day: 480, grace_minutes: 10, minor_band_end_minutes: 30, major_band_end_minutes: 90, minor_penalty: '100.00', major_penalty: '200.00', penalty_currency: 'INR', weekly_off_days: [5, 6] }
// 10:20 in India.
export const record = { id: 7, date: '2026-11-26', check_in: '2026-11-26T04:50:00Z', check_out: '2026-11-26T13:30:00Z', notes: '', is_edited: false, is_open: false, is_stale: false, worked_minutes: 460, late_minutes: 20, late_band: 'minor' }
export const correction = {
  id: 5, user: dev, date: '2026-11-25', requested_check_in: '2026-11-25T04:30:00Z', requested_check_out: null, clear_check_out: false, original_check_in: null, original_check_out: null,
  reason: '<b>forgot</b>', status: 'pending', decided_by: null, decided_at: null, decision_note: '', created_at: '2026-11-26T04:00:00Z', can_decide: true, can_cancel: false,
}
export const mine = {
  month: '2026-11', person: me, shift, today: null, can_punch: true, is_off_today: false, day_ends_at: null,
  missing_checkouts: [{ id: 3, date: '2026-11-20' }], records: [record],
  summary: { total: '7h 40m', average: '7h 40m', present_days: 1, counts: { full: 1 }, cells: [{ day: 26, state: 'full', pct: 95, is_today: false, title: '26 Nov: 7h 40m' }], leading_blanks: 6 },
  week: [{ date: '2026-11-26', minutes: 460, formatted: '7h 40m', pct: 95, is_today: false, state: 'worked' }], week_total: '7h 40m', corrections: [],
}
export const teamDay = { date: '2026-11-26', is_today: false, is_off_day: false, holiday: '', shift, rows: [
  { person: dev, role: 'developer', state: 'done', record, net: '7h 40m', progress: 95 },
  { person: me, role: 'owner', state: 'absent', record: null, net: '', progress: 0 },
] }
export const corrections = { can_review: true, max_age_days: 60, mine: [], pending: [correction], decided: [] }
