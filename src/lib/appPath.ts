const ID = '(\\d{1,15})'
const UUID = '([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})'

/** Old website path to a screen here. `$1` is the id (or report key) in the path. */
const PATHS: [string, string][] = [
  ['/(?:dashboards?/)?', '/home'],
  ['/tickets/', '/tickets'],
  ['/tickets/kanban/', '/tickets/board'],
  ['/tickets/list/', '/tickets'],
  [`/tickets/${ID}/`, '/tickets/$1'],
  [`/tickets/${ID}/edit/`, '/tickets/$1/edit'],
  [`/products/\\d+/tickets/${ID}/`, '/tickets/$1'],
  ['/errors/', '/errors'],
  [`/errors/${ID}/`, '/errors/$1'],
  [`/products/\\d+/errors/${ID}/`, '/errors/$1'],
  ['/products/', '/products'],
  ['/products/projects/', '/projects'],
  [`/products/${ID}/(?:lifecycle|project)/`, '/products/$1/project'],
  [`/dashboards/product/${ID}/`, '/products/$1/dashboard'],
  ['/dashboards/audit/', '/audit'],
  [`/products/${ID}/`, '/products/$1'],
  ['/leads/', '/leads'],
  ['/leads/website/', '/leads/website'],
  [`/leads/${ID}/`, '/leads/$1'],
  ['/expenses/', '/expenses'],
  [`/expenses/${ID}/`, '/expenses/$1'],
  ['/costing/', '/costing'],
  [`/costing/${ID}/`, '/costing/$1'],
  ['/automation/', '/automation'],
  [`/automation/${ID}/edit/`, '/automation/$1/edit'],
  ['/feedback/', '/surveys'],
  [`/feedback/${ID}/`, '/surveys/$1'],
  ['/feedback/cs-hub/', '/customer-success'],
  ['/team/', '/team'],
  [`/team/${ID}/`, '/team/$1'], // the membership id on both
  ['/reports/', '/reports'],
  ['/reports/([a-z0-9_-]+)/', '/reports/$1'],
  ['/profile/', '/profile'],
  ['/leave/', '/leave'],
  ['/leave/apply/', '/leave'],
  ['/leave/approvals/', '/leave/approvals'],
  ['/leave/calendar/', '/leave/calendar'],
  ['/leave/policies/', '/leave/policies'],
  ['/attendance/', '/attendance'],
  ['/attendance/corrections/', '/attendance/corrections'],
  ['/attendance/team/', '/attendance/team'],
  ['/attendance/timesheet/', '/attendance/timesheet'],
  [`/attendance/timesheet/${ID}/`, '/attendance/timesheet/$1'],
  ['/payroll/', '/payroll'],
  ['/payroll/preview/', '/payroll/preview'],
  [`/payroll/runs/${ID}/`, '/payroll/runs/$1'],
  [`/payroll/payslips/${ID}/`, '/payroll/payslips/$1'],
  ['/payroll/me/', '/payroll/me'],
  [`/payroll/me/${ID}/`, '/payroll/me/$1'],
  ['/payroll/holidays/', '/payroll/holidays'],
  ['/payroll/profiles/', '/payroll/profiles'],
  ['/dsr/', '/dsr/log'],
  ['/dsr/day/', '/dsr'],
  ['/notifications/', '/notifications'],
  ['/app-users/', '/app-users'],
  ['/app-users/cards/', '/app-users/cards'],
  [`/app-users/cards/${UUID}/`, '/app-users/cards/$1'],
  ['/app-users/scan-quality/', '/app-users/scan-quality'],
  [`/app-users/${UUID}/`, '/app-users/$1'],
  ['/settings/email/', '/settings/email'],
  ['/servers/', '/servers'],
]
const RULES = PATHS.map(([from, to]) => [new RegExp(`^${from}$`), to] as const)

/** null when that screen is not built here, so no link is made. Query strings and anchors are dropped, except which month and person of attendance. */
export function appPath(url: string): string | null {
  const [path = '', query = ''] = (url.split('#')[0] ?? '').split('?')
  const rule = RULES.find(([pattern]) => pattern.test(path))
  if (!rule) return null
  const to = path.replace(rule[0], rule[1])
  if (to !== '/attendance') return to
  const kept = [...new URLSearchParams(query)].filter(([key, value]) => (key === 'month' && /^\d{4}-\d\d$/.test(value)) || (key === 'user_id' && /^\d{1,15}$/.test(value)))
  return kept.length ? `${to}?${new URLSearchParams(kept)}` : to
}
