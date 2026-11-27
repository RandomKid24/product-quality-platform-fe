// For tests only. Shapes follow the backend's schema (ProductList, ProductDetail).
const base = { id: 3, key: 'AUM', name: '<b>Aurum</b>', icon: '', description: 'Shop <script>x</script>', health: 'critical', open_errors: 4, open_tickets: 9, stale_tickets: 2, avg_score: null }
export const productList = {
  results: [{ ...base, version_count: 2, errors_this_week: 12, daily_errors: [0, 1, 2, 3, 4, 2, 0] }],
  summary: { products: 5, open_errors: 20, open_tickets: 31, attention: 2 }, count: 1, page: 1, pages: 1,
}
export const product = {
  ...base, avg_score: 4.25, default_environment: 'production', stage: 'fe', start_date: '2026-03-01', end_date: null,
  permissions: { can_manage: true, can_manage_keys: true, can_work: true },
  lead: { id: 7, name: 'Dev One' }, survey_count: 1, rule_count: 0,
  versions: [{ id: 1, version: '1.4.0', released_at: '2026-10-14T09:00:00+05:30', is_current: true }, { id: 2, version: '1.3.0', released_at: null, is_current: false }],
  milestones: [{ id: 1, name: 'Public <i>beta</i>', description: '', target_date: '2026-12-01', status: 'in_progress' }],
}
