import { expect, test } from 'vitest'
import { appPath } from './appPath'

test('turns old website paths into screens here, and gives null when there is none', () => {
  const cases: [string, string | null][] = [
    ['/tickets/5/', '/tickets/5'], ['/tickets/kanban/', '/tickets/board'], ['/tickets/list/', '/tickets'], ['/tickets/5/edit/', '/tickets/5/edit'],
    ['/products/3/tickets/8/', '/tickets/8'], ['/products/3/errors/9/', '/errors/9'], ['/products/3/', '/products/3'], ['/errors/', '/errors'],
    ['/leads/website/', '/leads/website'], ['/leads/4/', '/leads/4'], ['/costing/2/', '/costing/2'], ['/costing/', '/costing'],
    ['/feedback/', '/surveys'], ['/feedback/7/', '/surveys/7'], ['/feedback/cs-hub/', '/customer-success'], ['/automation/6/edit/', '/automation/6/edit'],
    ['/reports/attendance-summary/', '/reports/attendance-summary'], ['/team/', '/team'], ['/team/12/', '/team/12'], ['/profile/', '/profile'],
    ['/attendance/?month=2026-11', '/attendance?month=2026-11'], ['/attendance/?user_id=4&next=/x', '/attendance?user_id=4'], ['/attendance/?month=bad', '/attendance'],
    ['/attendance/corrections/', '/attendance/corrections'], ['/payroll/runs/3/', '/payroll/runs/3'], ['/payroll/me/', '/payroll/me'], ['/payroll/me/8/', '/payroll/me/8'], ['/serop/', null], ['/servers/', '/servers'], ['/settings/email/', '/settings/email'], ['/app-users/cards/', '/app-users/cards'],
    ['/app-users/0a1b2c3d-0000-4000-8000-000000000001/', '/app-users/0a1b2c3d-0000-4000-8000-000000000001'], ['/app-users/export.csv', null],
    ['/dashboards/#todo-card', '/home'], ['/', '/home'], ['/notifications/', '/notifications'],
    ['/dsr/', '/dsr/log'], ['/dsr/day/', '/dsr'],
    ['/expenses/', '/expenses'], ['/expenses/4/#discussion', '/expenses/4'],
    ['/leave/', '/leave'], ['/leave/approvals/', '/leave/approvals'], ['/leave/calendar/', '/leave/calendar'],
    ['/products/projects/', '/projects'], ['/products/3/lifecycle/', '/products/3/project'], ['/products/3/project/', '/products/3/project'],
    ['/dashboards/product/3/', '/products/3/dashboard'], ['/dashboards/audit/', '/audit'],
    ['/products/3/delete/', null], ['https://evil.example/tickets/1/', null], ['//evil.example', null], ['', null],
  ]
  for (const [from, to] of cases) expect(appPath(from), from).toBe(to)
})
