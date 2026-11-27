// For tests only. Shapes follow the backend's schema (Sheet, Entry, Log, SuggestionList).
const ann = { id: 1, name: 'Ann Lee' }
const dev = { id: 2, name: 'Dev Rao' }

export const entry = {
  id: 41, date: '2026-11-20', user: ann, task_name: '<b>Review</b> the pull request', product: { id: 1, name: 'Aurora Mobile' }, ticket: { id: 5, key: 'AUM-014' },
  category: 'ticket', status: 'completed', hours_spent: '1.50', notes: '<img src=x>', is_auto_logged: true, unverified: true, needs_time: true, elapsed: '3d 2h', can_edit: true,
}
export const frozen = { ...entry, id: 42, task_name: 'Stand-up', ticket: null, product: null, notes: '', is_auto_logged: false, unverified: false, needs_time: false, can_edit: false, hours_spent: '0.25', category: 'meeting' }

export const sheet = {
  summary_text: 'DSR 27 Nov\n- Fix <b>bug</b> (1.5 h)',
  date: '2026-11-20', person: ann, can_edit: true, locked_reason: '', entries: [entry, frozen], total_hours: '1.75', today_work: null,
  team: [{ person: ann, total_hours: '1.75', entries: 2, completed: 2 }, { person: dev, total_hours: '0.00', entries: 0, completed: 0 }],
}
export const lockedSheet = { ...sheet, can_edit: false, locked_reason: 'Only owners and admins can change an earlier day.', entries: [], total_hours: '0.00', team: [] }
export const suggestion = { ticket_id: 7, key: 'AUM-020', title: 'Fix the crash', product: 'Aurora Mobile', did: 'Resolved', hours: '2.00', category: 'ticket', status: 'completed' }
export const log = { summary_text: 'Last 7 days: 1.50 h', range: '7d', start: '2026-11-21', end: '2026-11-27', days: [{ date: '2026-11-25', hours: '1.50', entries: [entry] }], count: 500, completed: 1, total_hours: '1.50', truncated: true }
