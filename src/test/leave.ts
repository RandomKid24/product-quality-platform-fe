// For tests only. Shapes follow the backend's schema (MyLeave, Queue, Preview, Calendar, PolicyList).
const casual = { id: 3, name: 'Casual', is_paid: true, color: 'green', icon: 'coffee', max_days_per_year: '12.0', max_days_per_month: null, max_consecutive_days: null }
export const policy = casual

export const request = {
  id: 8, user: { id: 2, name: 'Dev Rao' }, policy: { id: 3, name: 'Casual' }, start_date: '2026-12-01', end_date: '2026-12-02', is_half_day: false,
  days: '2.0', paid_days: '2.0', unpaid_days: '0.0', split_mode: 'auto', status: 'pending', reason: '<b>family</b>', decided_by: null, decided_at: null, decision_note: '', created_at: '2026-11-27T09:00:00+05:30',
}
export const approved = { ...request, id: 9, start_date: '2026-11-05', end_date: '2026-11-05', is_half_day: true, days: '0.5', paid_days: '0.5', status: 'approved', reason: '', decided_by: { id: 1, name: 'Ann Lee' }, decided_at: '2026-11-04T10:00:00+05:30' }
export const myLeave = { year: 2026, can_approve: true, balances: [{ policy: casual, limit: '12.0', approved: '2.5', pending: '2.0', remaining: '9.5' }], requests: [request, approved] }
export const queue = {
  results: [{ ...request, auto: { paid: '1.0', unpaid: '1.0', reasons: ['Only 1 paid day is left this month.'] }, clash_people: ['Ann Lee'], clash_text: 'Ann Lee is also off.' }],
  counts: { pending: 1, approved: 4, rejected: 0, cancelled: 2 }, count: 1, page: 1, pages: 1,
}
export const preview = { days: '2.0', paid: '1.0', unpaid: '1.0', reasons: ['Only 1 paid day is left this month.'], clash_people: ['Dev Rao'], clash_text: 'Dev Rao is also off.' }

const day = (date: string, more: object = {}) => ({ date, in_month: date.startsWith('2026-12'), is_today: false, is_weekend: false, holiday: '', off_count: 0, entries: [], ...more })
export const calendar = {
  month: '2026-12', show_types: false, team: 6,
  weeks: [[
    day('2026-11-30'), day('2026-12-01', { off_count: 1, entries: [{ user_id: 2, name: 'Dev Rao', status: 'approved', half: false, policy: '' }, { user_id: 1, name: 'Ann Lee', status: 'pending', half: true, policy: '' }] }),
    day('2026-12-02', { holiday: 'Founders day' }), day('2026-12-03'), day('2026-12-04'), day('2026-12-05', { is_weekend: true }), day('2026-12-06', { is_weekend: true }),
  ]],
}
