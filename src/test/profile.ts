// For tests only. Shapes follow the backend's schema (Profile, SwitchList, ConnectedAppList).
export const profile = {
  id: 1, username: 'asha.k', name: 'Asha Kulkarni', first_name: 'Asha', last_name: 'Kulkarni', email: 'asha@example.com',
  discord_id: '', role: 'owner', joined_at: '2025-10-14T10:00:00+05:30', last_login: '2026-11-26T09:00:00+05:30',
  stats: [{ label: 'Open tickets', value: '3' }, { label: 'Logged this week', value: '2h 30m' }],
  recent: [{ id: 5, event_type: 'ticket_created', title: 'Created <b>AUM-001</b>', created_at: '2026-11-25T18:00:00+05:30' }],
  on_time_streak: 4, milestones: ['1 year with Acme this week. Thank you!'],
}
export const switches = {
  kinds: [
    { kind: 'ticket', label: 'Tickets', enabled: true, locked: false },
    { kind: 'leave', label: 'Leave', enabled: false, locked: false },
    { kind: 'system', label: 'System', enabled: true, locked: true },
  ],
}
export const connected = {
  apps: [
    { id: 9, name: 'CardSnap', signed_in_at: '2026-11-01T10:00:00+05:30', last_used_at: '2026-11-20T10:00:00+05:30', last_used_ip: '10.0.0.1', expires_at: '2026-12-31T10:00:00+05:30' },
    { id: 10, name: 'Desk tool', signed_in_at: '2026-11-02T10:00:00+05:30', last_used_at: null, last_used_ip: null, expires_at: null },
  ],
}
