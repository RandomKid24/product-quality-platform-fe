// For tests only. Copied from the backend's real GET session/ response (apps/webapi/session.py).
export const signedIn = {
  platform_admin: false,
  user: { id: 1, name: 'Ann Lee', email: 'ann@example.com' },
  company: { id: 1, name: 'Acme Corp', role: 'owner' as const },
  companies: [
    { id: 1, name: 'Acme Corp', role: 'owner' as const },
    { id: 2, name: 'Beta Labs', role: 'viewer' as const },
  ],
}
