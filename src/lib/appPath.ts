const ID = '(\\d{1,15})'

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
  ['/dsr/', '/dsr/log'],
  ['/dsr/day/', '/dsr'],
  ['/notifications/', '/notifications'],
]
const RULES = PATHS.map(([from, to]) => [new RegExp(`^${from}$`), to] as const)

/** null when that screen is not built here, so no link is made. Query strings and anchors are dropped. */
export function appPath(url: string): string | null {
  const path = url.split(/[?#]/)[0] ?? ''
  const rule = RULES.find(([pattern]) => pattern.test(path))
  return rule ? path.replace(rule[0], rule[1]) : null
}
