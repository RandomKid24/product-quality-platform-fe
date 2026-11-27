// For tests only. Shapes follow the backend's schema (Home).
const ticket = {
  id: 5, key: 'AUM-014', title: '<i>Broken</i> login', type: 'bug', status: 'open', priority: 'high', product: { id: 1, name: 'Aurum' },
  assignees: [], deadline: '2026-11-20T10:00:00+05:30', is_overdue: true, created_at: '2026-11-01T10:00:00+05:30', updated_at: '2026-11-02T10:00:00+05:30',
}
export const admin = {
  open_errors: 11, open_tickets: 15,
  approvals: { count: 8, items: [{ kind: 'leave', id: 1, who: { id: 2, name: 'Dev One' }, date: '2026-12-01', detail: 'Casual · 1 Dec · 1 day', can_decide: true }, { kind: 'correction', id: 2, who: { id: 1, name: 'Ann Lee' }, date: '2026-11-20', detail: '<b>forgot</b>', can_decide: false }] },
  team_today: {
    counts: { working: 1, done: 0, leave: 1, not_in: 0, late: 1 },
    people: [
      { id: 2, name: 'Dev One', state: 'in', late_minutes: 75, check_in: '2026-11-27T11:15:00+05:30', check_out: null, leave: null },
      { id: 3, name: 'Dev Two', state: 'leave', late_minutes: 0, check_in: null, check_out: null, leave: { policy: 'Casual', status: 'pending', is_half_day: false, start_date: '2026-11-27', end_date: '2026-11-29' } },
    ],
  },
  activity: [
    { id: 1, event_type: 'ticket_created', title: 'AUM-014 created', actor: { id: 2, name: 'Dev One' }, created_at: '2026-11-27T09:00:00+05:30', target: { type: 'ticket', id: 5 } },
    { id: 2, event_type: 'member_joined', title: 'newbie joined', actor: null, created_at: '2026-11-27T08:00:00+05:30', target: null },
  ],
}
export const home = {
  quote: 'Measure first, then guess less.',
  greetings: { morning: ['Morning line'], afternoon: ['Afternoon line'], evening: ['Evening line'], night: ['Night line'] },
  date: '2026-11-27',
  attendance: { check_in: '2026-11-27T10:05:00+05:30', check_out: null, today_minutes: 135, is_weekly_off: false, on_leave_today: false, month_label: 'November', present_days: 18, worked_minutes: 8700, early_line: 'In early. Nice start.', on_time_streak: 4 },
  dsr_today: { logged: '2h 30m', basis: '8h', basis_word: 'shift', percent: 31, state: 'low' },
  dsr_nudge: true,
  week: { total: '21h 15m', target: '8h', days: [{ label: 'Mon', hours: '8h', percent: 100, met: true, today: false, future: false }, { label: 'Tue', hours: '0m', percent: 0, met: false, today: true, future: false }] },
  my_tickets: [ticket], my_ticket_count: 9, due_soon: [ticket],
  leave_balances: [{ policy: 'Casual', is_unlimited: false, used: '2', remaining: '10', limit: '12', remaining_percent: 83, has_pending: true }, { policy: 'Unpaid', is_unlimited: true, used: '1', remaining: '', limit: '', remaining_percent: null, has_pending: false }],
  pending_leave: 1,
  error_pulse: { week: 40, delta: -3, new_week: 2, new_delta: 1, regressed: 1, daily: [1, 2, 3, 0, 4, 5, 2, 1, 0, 2, 3, 4, 5, 6], noisiest: [{ id: 9, title: '<img src=x onerror=alert(1)>', product: { id: 1, name: 'Aurum' }, this_week: 12 }] },
  milestones: ['10 tickets resolved this week'],
  admin,
}
