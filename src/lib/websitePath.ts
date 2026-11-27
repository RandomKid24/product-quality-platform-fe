/** Screens whose address differs from the old website's. */
const OTHER: [RegExp, string][] = [
  [/^\/home$/, '/'],
  [/^\/profile\/sdk-guide$/, '/profile'],
  [/^\/products\/(\d+)\/(?:surveys|automation|api-docs)$/, '/products/$1'],
  [/^\/surveys(?=\/|$)/, '/feedback'],
  [/^\/customer-success$/, '/feedback/cs-hub'],
  [/^\/audit$/, '/dashboards/audit'],
  [/^\/summary$/, '/dashboards/reports'],
  [/^\/projects$/, '/products/projects'],
  [/^\/products\/(\d+)\/dashboard$/, '/dashboards/product/$1'],
  [/^\/products\/(\d+)\/project$/, '/products/$1/lifecycle'],
]

/** The matching page of the old website, which presence uses to say what a person is doing. */
export function websitePath(path: string) {
  const rule = OTHER.find(([pattern]) => pattern.test(path))
  const to = rule ? path.replace(rule[0], rule[1]) : path
  return to.endsWith('/') ? to : `${to}/`
}
