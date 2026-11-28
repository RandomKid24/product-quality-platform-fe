import { PageHeader } from '@/components/PageHeader'
import { Outlet } from 'react-router'
import type { AppUserStatus } from '@/api/platform'
import { useSession } from '@/api/session'
import { SubNav } from '@/components/SubNav'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DownloadIcon, PhoneIcon } from '@/components/ui/icons'
import { NoAccess } from '@/pages/NoAccess'
import { STATUS } from './words'

/** Keeps these screens, and so their requests, away from anyone the session does not allow. The server checks too. */
export function PlatformOnly() {
  return useSession().data?.platform_admin
    ? <Outlet />
    : <NoAccess message="Only owners and admins of the main company can open this." />
}

export function AppUsersHeader({ action }: { action?: React.ReactNode }) {
  return (
    <>
      <PageHeader icon={<PhoneIcon />} title="App users" className="mb-3">{action}</PageHeader>
      <SubNav label="App user pages" links={[
        { to: '/app-users', label: 'Users' },
        { to: '/app-users/cards', label: 'Saved cards' },
        { to: '/app-users/scan-quality', label: 'Scan quality' },
      ]} />
    </>
  )
}

/** A plain link: the browser downloads the file, and nothing is fetched until it is clicked. */
export function ExportButton({ href }: { href: string }) {
  return <Button asChild variant="outline" className="bg-card pointer-coarse:h-11"><a href={href} download><DownloadIcon /> Export CSV</a></Button>
}

const TONE = { active: 'success', revoked: 'danger', deleted: 'outline' } as const
export const StatusBadge = ({ status }: { status: AppUserStatus }) => <Badge variant={TONE[status] ?? 'outline'}>{STATUS[status] ?? status}</Badge>
