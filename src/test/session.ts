const FLAGS = ['manage_products', 'manage_api_keys', 'manage_team', 'delete_errors', 'view_audit_log', 'view_reports', 'manage_leads', 'manage_expenses', 'manage_costing', 'manage_payroll', 'manage_attendance', 'manage_leave_policies', 'approve_leave', 'manage_servers', 'see_all_dsr'] as const
const flags = (on: (flag: string) => boolean) => Object.fromEntries(FLAGS.map((f) => [f, on(f)])) as Record<(typeof FLAGS)[number], boolean>
/** What the server grants, as in apps/webapi/session.py: owners and admins everything, developers API keys, others nothing. */
export const permissionsFor = (role: string) => flags((f) => role === 'owner' || role === 'admin' || (role === 'developer' && f === 'manage_api_keys'))

// For tests only. Copied from the backend's real GET session/ response (apps/webapi/session.py).
export const signedIn = {
  platform_admin: false,
  permissions: permissionsFor('owner'),
  user: { id: 1, name: 'Ann Lee', email: 'ann@example.com' },
  company: { id: 1, name: 'Acme Corp', role: 'owner' as const },
  companies: [
    { id: 1, name: 'Acme Corp', role: 'owner' as const },
    { id: 2, name: 'Beta Labs', role: 'viewer' as const },
  ],
}
