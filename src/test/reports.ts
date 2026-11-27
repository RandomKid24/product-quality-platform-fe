// For tests only. Shapes follow the backend's schema (ReportList, Report).
export const reportList = {
  reports: [
    { key: 'tickets-open', title: 'Open tickets', blurb: 'What is still open?', group: 'tickets', filters: ['product', 'person'] },
    { key: 'hours', title: 'Hours logged', blurb: 'Who logged time?', group: 'projects', filters: ['period'] },
  ],
  groups: [{ value: 'tickets', label: 'Tickets' }, { value: 'projects', label: 'Projects and time' }],
  periods: [{ value: '7d', label: 'Last 7 days' }, { value: '30d', label: 'Last 30 days' }],
}
export const report = {
  key: 'hours', title: 'Hours logged', blurb: 'Who logged time?', group: 'projects', filters: ['period'],
  start: '2026-10-27', end: '2026-11-26', period: '30d', columns: ['Person', 'Hours'], numeric_columns: [1],
  rows: [['<b>Ann</b>', '1,204.5'], ['Dev', '—']], total: 2, limit: 500,
  kpis: [{ label: 'Total hours', value: '1,204.5' }], note: 'Hours come from the daily report.', products: [], people: [],
}
export const filtered = {
  ...report, key: 'tickets-open', title: 'Open tickets', filters: ['product', 'person'], period: '30d', total: 900,
  products: [{ id: 3, name: 'Aurum' }], people: [{ id: 7, name: 'Dev One' }],
}
