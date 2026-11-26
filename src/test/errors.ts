// For tests only. Shapes follow the backend's schema (ErrorList, ErrorDetail, OccurrenceList, TicketSaved).
const crash = {
  id: 7, title: "TypeError: Cannot read 'total' of undefined", error_type: 'TypeError', severity: 'critical', status: 'open',
  product: { id: 1, name: 'Aurora Mobile' }, occurrence_count: 1240, affected_user_count: 37,
  first_seen: '2026-11-01T09:00:00+05:30', last_seen: '2026-11-26T11:30:00+05:30',
  is_unread: true, is_regression: true, regression_count: 2, new_in_release: true, first_version: '2.4.0',
  daily: [0, 0, 1, 0, 2, 3, 1, 0, 0, 4, 2, 5, 8, 13], rising: true,
}
const timeout = {
  ...crash, id: 8, title: 'Request timed out', error_type: 'TimeoutError', severity: 'low', status: 'resolved',
  occurrence_count: 3, affected_user_count: 1, is_unread: false, is_regression: false, regression_count: 0,
  new_in_release: false, first_version: '', daily: Array(14).fill(0), rising: false,
}
export const errorList = { results: [crash, timeout], count: 2, open_count: 1, regressed_count: 1, page: 1, pages: 1 }
export const noErrors = { results: [], count: 0, open_count: 0, regressed_count: 0, page: 1, pages: 1 }
export const errorDetail = {
  ...crash, daily: [...Array(16).fill(0), ...crash.daily], fingerprint: 'abc123',
  by_version: [{ version: '2.4.0', count: 30 }, { version: '2.3.1', count: 9 }],
  linked_tickets: [{ id: 1, key: 'AUM-001', title: 'Login page crashes', status: 'open' }],
}
const occurrence = {
  id: 2, created_at: '2026-11-26T11:30:00+05:30', environment: 'production', version: '2.4.0', user_ref: 'user-91',
  page_url: 'javascript:alert(1)', device: 'Pixel 8', os: 'Android 15', browser: 'Chrome 130',
  stacktrace: 'TypeError: <img src=x onerror=alert(1)>\n    at checkout.js:10',
}
export const occurrences = { results: [occurrence], count: 2, page: 1, pages: 2 }
export const moreOccurrences = {
  results: [{ ...occurrence, id: 1, version: null, user_ref: '', stacktrace: '' }], count: 2, page: 2, pages: 2,
}
export const converted = {
  id: 42, key: 'AUM-042', title: 'Error: TypeError', type: 'bug', status: 'open', priority: 'high',
  product: { id: 1, name: 'Aurora Mobile' }, assignees: [], deadline: null, is_overdue: false,
  created_at: '2026-11-26T12:00:00+05:30', updated_at: '2026-11-26T12:00:00+05:30', warning: null,
}
