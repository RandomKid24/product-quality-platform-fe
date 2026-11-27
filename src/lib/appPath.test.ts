import { expect, test } from 'vitest'
import { appPath } from './appPath'

test('turns old website paths into screens here, and gives null when there is none', () => {
  const cases: [string, string | null][] = [
    ['/tickets/5/', '/tickets/5'], ['/tickets/kanban/', '/tickets/board'], ['/tickets/list/', '/tickets'], ['/tickets/5/edit/', '/tickets/5/edit'],
    ['/products/3/tickets/8/', '/tickets/8'], ['/products/3/errors/9/', '/errors/9'], ['/products/3/', '/products/3'], ['/errors/', '/errors'],
    ['/leads/website/', '/leads/website'], ['/leads/4/', '/leads/4'], ['/costing/2/', '/costing/2'], ['/costing/', '/costing'],
    ['/feedback/', '/surveys'], ['/feedback/7/', '/surveys/7'], ['/feedback/cs-hub/', '/customer-success'], ['/automation/6/edit/', '/automation/6/edit'],
    ['/reports/attendance-summary/', '/reports/attendance-summary'], ['/team/', '/team'], ['/team/12/', '/team/12'], ['/profile/', '/profile'],
    ['/dashboards/#todo-card', '/home'], ['/', '/home'], ['/notifications/', '/notifications'],
    ['/dsr/', '/dsr/log'], ['/dsr/day/', '/dsr'],
    ['/expenses/', '/expenses'], ['/expenses/4/#discussion', '/expenses/4'],
    ['/leave/', '/leave'], ['/leave/approvals/', '/leave/approvals'], ['/leave/calendar/', '/leave/calendar'],
    ['/attendance/?month=2026-11', null], ['/payroll/runs/', null], ['/payroll/me/', null], ['/products/projects/', null],
    ['/products/3/lifecycle/', null], ['/attendance/?user_id=4', null], ['/dashboards/audit/', null], ['https://evil.example/tickets/1/', null], ['//evil.example', null], ['', null],
  ]
  for (const [from, to] of cases) expect(appPath(from), from).toBe(to)
})
