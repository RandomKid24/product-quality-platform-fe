// For tests only. Shapes follow the backend's schema (Search, NotificationList).
export const notice = { id: 31, kind: 'mention', title: 'Dev One mentioned you on ticket AUM-014', body: '<b>look</b>', url: '/tickets/5/', actor: 'Dev One', read: false, created_at: '2026-11-27T09:00:00+05:30' }
export const noScreen = { ...notice, id: 32, kind: 'leave_decision', title: 'Your leave was approved', body: '', url: '/serop/', actor: null }
export const seen = { ...notice, id: 33, title: 'Old news', url: '/serop/', read: true }
export const notices = { results: [notice, noScreen, seen], unread: 12, count: 3, page: 1, pages: 1 }
export const noNotices = { results: [], unread: 0, count: 0, page: 1, pages: 1 }

export const found = {
  groups: [
    { kind: 'errors', label: 'Errors', items: [{ id: 9, title: '<i>TypeError</i> in pay', subtitle: 'Aurum · Open · 4 times', snippet: '<b>trace</b>', url: '/errors/9/' }] },
    { kind: 'people', label: 'People', items: [{ id: 4, title: 'Dev One', subtitle: '@dev1 · attendance', snippet: '', url: '/attendance/?user_id=4' }] },
    { kind: 'leave', label: 'My leave', items: [{ id: 1, title: 'Dec 01 – Dec 01 · Pending', subtitle: 'My leave', snippet: '', url: '/leave/' }] },
    { kind: 'leave', label: 'Team leave', items: [{ id: 2, title: 'Dev Two · Dec 02 – Dec 02', subtitle: 'Leave', snippet: '', url: '/leave/approvals/' }] },
    { kind: 'servers', label: 'Servers', items: [{ id: 6, title: 'Build box', subtitle: 'Server', snippet: '', url: '/serop/6/' }] },
    { kind: 'pages', label: 'Go to', items: [{ id: null, title: 'Team', subtitle: 'Page', snippet: '', url: '/team/' }, { id: null, title: 'Payroll runs', subtitle: 'Page', snippet: '', url: '/payroll/' }, { id: null, title: 'Server list', subtitle: 'Page', snippet: '', url: '/serop/' }] },
  ],
}
