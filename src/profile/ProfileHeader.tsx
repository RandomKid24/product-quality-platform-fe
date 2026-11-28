import { PageHeader } from '@/components/ui/app-shell'
import { SubNav } from '@/components/SubNav'

export function ProfileHeader() {
  return (
    <>
      <PageHeader title="Your profile" className="mb-3" />
      <SubNav label="Profile pages" links={[{ to: '/profile', label: 'Your details' }, { to: '/profile/sdk-guide', label: 'SDK guide' }]} />
    </>
  )
}
