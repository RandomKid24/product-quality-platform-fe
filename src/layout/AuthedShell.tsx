import { useNavigate } from 'react-router'
import { useLogout, useSession, useSwitchCompany, type Role } from '@/api/session'
import { Alert } from '@/components/ui/alert'
import { EmptyState } from '@/components/ui/empty-state'
import { BuildingIcon, UserIcon } from '@/components/ui/icons'
import { OrgSwitcher } from '@/components/ui/org-switcher'
import { UserMenu } from '@/components/ui/user-menu'
import { Bell } from '@/notifications/Bell'
import { Search } from '@/search/Search'
import { AppShell } from './AppShell'

const ROLES: Record<Role, string> = { owner: 'Owner', admin: 'Admin', developer: 'Developer', support: 'Support', viewer: 'Viewer' }

/** The app shell filled from the session: company switcher, current user and sign out. */
export function AuthedShell() {
  const session = useSession().data
  const navigate = useNavigate()
  const switchCompany = useSwitchCompany(() => void navigate('/'))
  const logout = useLogout(() => void navigate('/login', { replace: true }))
  if (!session) return null // RequireAuth only renders this with a session

  const { user, company, companies } = session
  const problem = logout.error ?? switchCompany.error

  return (
    <AppShell
      manager={company?.role === 'owner' || company?.role === 'admin'}
      platformAdmin={session.platform_admin}
      company={
        company ? (
          <OrgSwitcher
            // On a phone only the badge shows, so search and the bell fit. Its label still names the company.
            className="w-auto max-w-64 border-0 bg-transparent p-1 pointer-coarse:min-h-11 max-sm:gap-1 max-sm:[&>span:nth-child(2)]:sr-only"
            orgs={companies.map((c) => ({ id: String(c.id), name: c.name, plan: ROLES[c.role] }))}
            value={String(company.id)}
            onChange={(id) => {
              if (Number(id) !== company.id && !switchCompany.isPending) switchCompany.mutate(Number(id))
            }}
          />
        ) : null
      }
      user={
        <>
          {company && <Search />}
          {company && <Bell key={company.id} />}
          <UserMenu
            name={user.name}
            email={user.email}
            items={company ? [{ label: 'Your profile', icon: <UserIcon />, onSelect: () => void navigate('/profile') }] : []}
            onSignOut={() => logout.mutate()}
          />
        </>
      }
      banner={problem ? <Alert variant="danger" className="mb-4">{problem.message}</Alert> : null}
    >
      {company ? undefined : (
        <EmptyState
          icon={<BuildingIcon />}
          title="You are not part of a company yet"
          description="Ask an owner or admin to add you to their team."
        />
      )}
    </AppShell>
  )
}
