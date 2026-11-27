// For tests only. Shapes from GET /api/web/v1/schema/ (batch 10).
export const product = {
  id: 3, key: 'AUM', name: 'Aurora', icon: '', description: 'The shop app.', health: 'healthy', open_errors: 0, open_tickets: 0, stale_tickets: 0,
  avg_score: null, default_environment: 'production', stage: 'fe', start_date: null, end_date: null, lead: null, survey_count: 0, rule_count: 0,
  permissions: { can_manage: true, can_manage_keys: true, can_work: true },
  versions: [], milestones: [{ id: 8, name: 'Beta', description: '', target_date: '2026-12-01', status: 'upcoming' }],
}
export const settings = { id: 3, name: 'Aurora', key: 'AUM', icon: '', description: 'The shop app.', default_environment: 'production', discord_webhook_url: '' }
export const apiKey = { id: 5, name: 'Live site', prefix: 'pq_abc1', state: 'active', created_at: '2026-11-01T10:00:00Z', expires_at: null, revoked_at: null, last_used_at: null }
export const SECRET = 'pq_abc1_THE-WHOLE-SECRET'
export const card = {
  id: 3, name: 'Aurora', stage: 'fe', stage_label: 'FE', days: 4, late_days: 0, lead: null, pod: [], phases: ['creation', 'fe', 'live'],
  start_date: null, end_date: null, crunch_open: 0, next_crunch: null,
}
const node = (key: string, label: string, state: string) => ({ key, label, state, since: null, days: null })
export const lifecycle = {
  ...card, nodes: [node('creation', 'Creation', 'done'), node('fe', 'FE', 'now'), node('be', 'BE', 'off'), node('live', 'Live', 'next')],
  next_stage: 'live', can_work: false, mention_people: [],
}
export const plan = {
  start_date: '2026-11-01', end_date: null, tech_stack: ['React'], srs: '', srs_updated_at: null, phases: ['creation', 'fe', 'live'],
  schedule: [{ phase: 'fe', start: '2026-11-02', end: null, hours: 12.5 }], lead: { id: 1, name: 'Ann Lee' }, pod: [{ id: 1, name: 'Ann Lee' }, { id: 2, name: 'Raj' }],
  can_work: false, presets: { full: ['creation', 'fe', 'live'] }, members: [{ id: 1, name: 'Ann Lee', role: 'owner' }, { id: 2, name: 'Raj', role: 'developer' }],
}
export const noEntries = { results: [], can_work: false, count: 0, page: 1, pages: 1 }
