// For tests only. Shapes follow the backend's schema (MemberList, MemberPage).
export const owner = {
  id: 10, user_id: 1, username: 'ann', name: 'Ann Lee', first_name: 'Ann', last_name: 'Lee', email: 'ann@example.com', discord_id: '',
  role: 'owner', is_leave_approver: false, late_exempt: false, joined_at: '2026-01-05T10:00:00+05:30', is_you: true, can_edit: false, can_remove: false,
}
export const dev = {
  id: 11, user_id: 7, username: 'dev1', name: '<b>Dev</b> One', first_name: 'Dev', last_name: 'One', email: null, discord_id: null,
  role: 'developer', is_leave_approver: true, late_exempt: false, joined_at: '2026-03-14T10:00:00+05:30', is_you: false, can_edit: true, can_remove: true,
}
export const list = { results: [owner, dev], role_counts: { owner: 1, admin: 0, developer: 1, support: 0, viewer: 0 }, can_manage: true, count: 2, page: 1, pages: 1 }
export const ticket = {
  id: 5, key: 'AUM-014', title: '<i>Broken</i> login', type: 'bug', status: 'open', priority: 'high', product: { id: 1, name: 'Aurum' },
  assignees: [], deadline: null, is_overdue: false, created_at: '2026-11-01T10:00:00+05:30', updated_at: '2026-11-02T10:00:00+05:30',
}
export const memberPage = { member: dev, open_count: 12, resolved_30d: 3, tickets: [ticket], on_time_streak: 4, milestones: ['First ticket resolved'] }
