// For tests only. The backend's real example responses for the tickets API.
export const meta = {
  ticket_statuses: [['open', 'Open'], ['assigned', 'Assigned'], ['in_progress', 'In Progress'], ['testing', 'Testing'], ['resolved', 'Resolved'], ['closed', 'Closed']].map(([value, label]) => ({ value: value!, label: label! })),
  ticket_priorities: [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['critical', 'Critical']].map(([value, label]) => ({ value: value!, label: label! })),
  ticket_types: [['bug', 'Bug'], ['feature', 'Feature'], ['question', 'Question']].map(([value, label]) => ({ value: value!, label: label! })),
  roles: [{ value: 'owner', label: 'Owner' }, { value: 'admin', label: 'Admin' }, { value: 'developer', label: 'Developer' }, { value: 'support', label: 'Support' }, { value: 'viewer', label: 'Viewer' }],
  error_statuses: [['open', 'Open'], ['investigating', 'Investigating'], ['resolved', 'Resolved'], ['ignored', 'Ignored']].map(([value, label]) => ({ value: value!, label: label! })),
  error_severities: [['critical', 'Critical'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low'], ['info', 'Info']].map(([value, label]) => ({ value: value!, label: label! })),
  notification_kinds: [],
  dsr_categories: [{ value: 'ticket', label: 'Ticket' }, { value: 'meeting', label: 'Meeting' }, { value: 'other', label: 'Other' }],
  dsr_statuses: [{ value: 'completed', label: 'Completed' }, { value: 'in_progress', label: 'In Progress' }, { value: 'blocked', label: 'Blocked' }],
  leave_statuses: [{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }, { value: 'cancelled', label: 'Cancelled' }],
  correction_statuses: [{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }, { value: 'cancelled', label: 'Cancelled' }],
  expense_categories: [{ value: 'tea', label: 'Tea' }, { value: 'trip', label: 'Trip' }, { value: 'other', label: 'Other' }],
  lead_statuses: [['generated', 'Lead generated'], ['req_gathering', 'Requirement gathering'], ['estimation', 'Estimation'], ['quote_sent', 'Quotation sent'], ['won', 'Won'], ['lost', 'Lost']].map(([value, label]) => ({ value: value!, label: label! })),
  survey_types: [{ value: 'nps', label: 'Net Promoter Score' }, { value: 'csat', label: 'Customer Satisfaction' }, { value: 'ces', label: 'Customer Effort Score' }],
  survey_statuses: [{ value: 'draft', label: 'Draft' }, { value: 'active', label: 'Active' }, { value: 'closed', label: 'Closed' }],
  rule_triggers: [{ value: 'error_threshold', label: 'Error Occurrence Threshold' }, { value: 'new_error', label: 'New Error Group' }],
  rule_actions: [{ value: 'create_ticket', label: 'Create Ticket' }, { value: 'notify_only', label: 'Notify Only' }],
}

const people = [{ id: 1, name: 'Ann Lee' }, { id: 2, name: 'Dev Rao' }]
export const filters = { products: [{ id: 1, name: 'Aurora Mobile' }], assignees: people }

const billing = {
  id: 2, key: '#2', title: 'General question about billing', type: 'question', status: 'resolved', priority: 'low', product: null,
  assignees: [], deadline: null, is_overdue: false,
  created_at: '2026-11-26T12:11:37.027963+05:30', updated_at: '2026-11-26T12:11:37.027967+05:30',
}
const crash = {
  id: 1, key: 'AUM-001', title: 'Login page crashes', type: 'bug', status: 'open', priority: 'critical', product: { id: 1, name: 'Aurora Mobile' },
  assignees: people, deadline: '2026-11-25T12:11:37.023562+05:30', is_overdue: true,
  created_at: '2026-11-26T12:11:37.025389+05:30', updated_at: '2026-11-26T12:11:37.025392+05:30',
}
export const list = { results: [{ ...billing, is_unread: true }, { ...crash, is_unread: false }], count: 2, open_count: 1, page: 1, pages: 1 }
export const emptyList = { results: [], count: 0, open_count: 0, page: 1, pages: 1 }

export const detail = {
  ...crash,
  description: 'Steps:\n1. Open https://example.com/login\n2. It crashes', source: 'manual',
  created_by: people[1], former_assignees: '', watcher_count: 1, following: true,
  linked_error_group: { id: 1 }, milestone: { id: 1, name: 'Version 2' },
  activity: [{ id: 1, event_type: 'ticket_created', title: 'Ticket created: Login page crashes', description: '', actor: people[1], created_at: '2026-11-26T12:11:37.026799+05:30' }],
}

export const comments = {
  results: [{ id: 1, author: people[0], body: '@dev can you check this?\nSeen on Android.', mentions: [{ id: 2, name: 'Dev Rao', username: 'dev' }], created_at: '2026-11-26T12:11:37.027183+05:30' }],
  count: 1, page: 1, pages: 1,
}
