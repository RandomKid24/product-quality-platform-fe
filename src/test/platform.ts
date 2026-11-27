// For tests only. Shapes follow apps/webapi/cardsnap.py, mail.py and servers.py in the backend.
import { signedIn } from './session'

export const admin = { ...signedIn, platform_admin: true }
export const ID = '0a1b2c3d-0000-4000-8000-000000000001'
export const CARD_ID = '0a1b2c3d-0000-4000-8000-000000000002'

export const appUser = {
  id: ID, email: 'pat@example.com', name: 'Pat <i>Rao</i>', avatar_url: 'https://pictures.example.com/pat.png', auth_provider: 'google' as const,
  status: 'active' as const, email_verified: true, created_at: '2026-10-01T04:30:00Z', last_login_at: null, revoked_at: null,
  revoked_reason: '', deleted_at: null, cloud_backup_enabled: true, cloud_consent_at: '2026-10-02T04:30:00Z', cloud_consent_version: 1,
  cloud_consent_off_at: null,
}
const series = [{ day: '2026-11-26', n: 0, pct: 0 }, { day: '2026-11-27', n: 2, pct: 100 }]
export const userList = {
  results: [appUser], count: 1, page: 1, pages: 1,
  stats: { total: 4, active_7: 2, active_30: 3, new_today: 0, new_week: 1, new_month: 2, google: 1, password: 3, revoked: 0, google_pct: 25, series },
}
export const userPage = { user: appUser, sessions: [], events: [{ event: 'force_logout', ip: null, user_agent: '', created_at: '2026-11-01T04:30:00Z' }], card_count: 2 }

const owner = { id: ID, email: 'pat@example.com', name: 'Pat Rao' }
export const card = {
  id: CARD_ID, owner, name: 'Sam Lee', company: '<b>Orbit</b>', designation: 'Buyer', phones: ['+91 90000 00000'], emails: ['sam@orbit.example'],
  exhibition_name: 'Expo', scan_count: 2, updated_at: '2026-11-01T04:30:00Z',
}
export const cardDetail = {
  ...card, website: 'javascript:alert(1)', address: '', notes: 'Met at <script>stall 4</script>', linkedin_url: '', twitter_handle: '', tags: ['vip'],
  is_favorite: false, created_at: '2026-10-01T04:30:00Z', created_at_client: '2026-10-01T04:30:00Z', updated_at_client: '2026-10-01T04:30:00Z', other_cards: 1,
}
const cardStats = { total: 2, week: 1, users_on: 1 }
export const byPerson = {
  view: 'users' as const, users: [{ ...owner, cloud_backup_enabled: true, card_count: 2, last_backup: '2026-11-01T04:30:00Z' }], cards: [],
  stats: cardStats, sort: '', owners: [], exhibitions: [], count: 1, page: 1, pages: 1,
}
export const allCards = {
  ...byPerson, view: 'cards' as const, users: [], cards: [card], sort: '-updated',
  owners: [{ value: ID, label: 'Pat Rao' }], exhibitions: [{ value: 'Expo', label: 'Expo' }],
}

const row = { field: 'name', label: 'Name', scans: 10, ok: 8, edited: 2, added: 0, removed: 0, fixed_format: 0, fixes: 2, fix_rate: 20, confidence: 0.9 }
export const compared = {
  view: 'compare' as const, has_any: true, versions: [{ value: '1.0', label: '1.0' }, { value: '1.1', label: '1.1' }], version: '', scans: 0, rate: null, rows: [], per_version: [],
  a: '1.0', b: '1.1', a_scans: 10, b_scans: 10, a_rate: 20, b_rate: 10,
  compare_rows: [
    { field: 'name', label: 'Name', a: row, b: { ...row, fix_rate: 10, confidence: null }, change: -10, tone: 'good' as const },
    { field: 'company', label: 'Company', a: row, b: { ...row, fix_rate: null }, change: null, tone: '' as const },
  ],
}

export const mail = {
  api_url: 'https://mail.example.com/send', mailbox_id: 'box1', from_address: 'crm@example.com', has_saved_key: true,
  updated_at: '2026-11-01T04:30:00Z', updated_by: 'Ann Lee',
  active: { api_url: 'https://mail.example.com/send', mailbox_id: 'box1', from_address: 'crm@example.com', source: 'ui' as const },
  problem: '', sender_mismatch: false, default_from: 'CardSnap <no-reply@localhost>',
  stats: { today: 0, week: 1, month: 1, total: 1, failed: 0, series },
  recent: [{ to_addrs: 'ann@example.com', subject: 'CardSnap test email', status: 'failed' as const, error: 'Mailflare answered 401', created_at: '2026-11-01T04:30:00Z' }],
}

export const shared = {
  id: 3, name: 'Edge', host: 'edge.example.com', username: 'deploy', connection_type: 'password', has_password: true,
  added_by: { id: 1, name: 'Ann Lee' }, created_at: '2026-11-01T04:30:00Z', projects: [{ id: 1, name: 'Shop', path: '/srv/shop' }],
}
