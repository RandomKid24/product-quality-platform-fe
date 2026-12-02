import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useLogout, useSession, useSwitchCompany, type Role } from '@/api/session'
import { Alert } from '@/components/ui/alert'
import { DownloadIcon, SparkleIcon, UserIcon } from '@/components/ui/icons'
import { OrgSwitcher } from '@/components/ui/org-switcher'
import { UserMenu } from '@/components/ui/user-menu'
import { useBadges } from '@/api/inbox'
import { Bell } from '@/notifications/Bell'
import { Search } from '@/search/Search'
import { AppShell } from './AppShell'
import { CompanySetup } from './CompanySetup'
import { useInstallApp } from './InstallApp'
import { Online } from './Online'
import { usePresence } from './usePresence'
import { InstallButton, VersionButton } from './VersionButton'
import { WhatsNew } from './WhatsNew'

const ROLES: Record<Role, string> = { owner: 'Owner', admin: 'Admin', developer: 'Developer', support: 'Support', viewer: 'Viewer' }

/** The app shell filled from the session: company switcher, current user and sign out. */
export function AuthedShell() {
  const session = useSession().data
  const navigate = useNavigate()
  const switchCompany = useSwitchCompany(() => void navigate('/'))
  const logout = useLogout(() => void navigate('/login', { replace: true }))
  const presence = usePresence(session?.company?.id)
  const [news, setNews] = useState(false)
  const { run: install, dialog: installHelp } = useInstallApp()
  const badges = useBadges(useLocation().pathname, session?.company?.id).data
  if (!session) return null // RequireAuth only renders this with a session

  const { user, company, companies } = session
  const problem = logout.error ?? switchCompany.error

  const account = (
    <UserMenu
      name={user.name}
      email={user.email}
      items={[
        ...(install ? [{ label: 'Install app', icon: <DownloadIcon />, onSelect: install }] : []),
        ...(company ? [{ label: 'Your profile', icon: <UserIcon />, onSelect: () => void navigate('/profile') }] : []),
        // One tick later, so the menu has closed and given focus back before the dialog takes it.
        { label: "What's new", icon: <SparkleIcon />, onSelect: () => setTimeout(() => setNews(true)) },
      ]}
      onSignOut={() => logout.mutate()}
    />
  )
  const banner = problem ? <Alert variant="danger" className="mb-4">{problem.message}</Alert> : null

  if (!company)
    return (
      <>
        <CompanySetup name={user.name} email={user.email} account={account} banner={banner} />
        {news && <WhatsNew onClose={() => setNews(false)} />}
        {installHelp}
      </>
    )

  return (
    <>
      <AppShell
        permissions={session.permissions}
        badges={badges}
        footer={({ small, leaveMenu }) => (
          <>
            {install && <InstallButton small={small} onInstall={() => leaveMenu(install)} />}
            <VersionButton small={small} onOpen={() => leaveMenu(() => setNews(true))} />
          </>
        )}
        platformAdmin={session.platform_admin}
        company={
          <OrgSwitcher
            // On a phone only the badge shows, so search and the bell fit. Its label still names the company.
            className="w-auto max-w-64 border-0 bg-transparent p-1 pointer-coarse:min-h-11 max-sm:gap-1 max-sm:[&>span:nth-child(2)]:sr-only"
            orgs={companies.map((c) => ({ id: String(c.id), name: c.name, plan: ROLES[c.role] }))}
            value={String(company.id)}
            onChange={(id) => {
              if (Number(id) !== company.id && !switchCompany.isPending) switchCompany.mutate(Number(id))
            }}
          />
        }
        search={<Search />}
        user={
          <>
            <Online key={`online-${company.id}`} presence={presence} me={user.id} />
            <Bell key={company.id} />
            {account}
          </>
        }
      banner={banner}
    />
      {news && <WhatsNew onClose={() => setNews(false)} />}
        {installHelp}
    </>
  )
}
