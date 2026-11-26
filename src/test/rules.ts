// For tests only. Shapes follow the backend's schema (RuleList, ProductList, MemberList).
export const rule = {
  id: 7, name: '<b>Crash</b> watch', product: { id: 1, name: 'Aurora Mobile' }, trigger_type: 'error_threshold', severity: 'critical',
  threshold_count: 10, window_minutes: 60, action: 'create_ticket', assign_to: { id: 2, name: 'Sam P' }, is_active: true,
  last_triggered_at: '2026-11-20T09:00:00+05:30', trigger_count: 3, created_at: '2026-11-01T10:00:00+05:30',
}
export const quiet = { ...rule, id: 8, name: 'New things', product: null, trigger_type: 'new_error', severity: '', assign_to: null, is_active: false, last_triggered_at: null, trigger_count: 0, action: 'notify_only' }
export const ruleList = {
  results: [rule, quiet], count: 2, page: 1, pages: 1,
  recent_logs: [
    { id: 1, rule: { id: 7, name: rule.name }, ticket: { id: 31, key: 'AUM-031', title: '[Auto] Crash on start' }, matched_count: 12, action_taken: 'create_ticket', created_at: '2026-11-20T09:00:00+05:30' },
    { id: 2, rule: { id: 8, name: 'New things' }, ticket: null, matched_count: 1, action_taken: 'notify_only', created_at: '2026-11-19T09:00:00+05:30' },
  ],
}
export const noRules = { results: [], recent_logs: [], count: 0, page: 1, pages: 1 }
const row = (id: number, name: string) => ({ id, name })
export const productPage = (page: number, pages: number, results = [row(1, 'Aurora Mobile')]) => ({ results, summary: { products: 2, open_errors: 0, open_tickets: 0, attention: 0 }, count: 2, page, pages })
export const productPage2 = productPage(2, 2, [row(2, 'Billing')])
export const teamPage = (page: number, pages: number, results = [{ id: 90, user_id: 1, name: 'Asha K' }]) => ({ results, role_counts: {}, can_manage: true, count: 2, page, pages })
export const teamPage2 = teamPage(2, 2, [{ id: 91, user_id: 2, name: 'Sam P' }])
