import { PageHeader } from '@/components/PageHeader'
import { SubNav } from '@/components/SubNav'

export function ProfileHeader() {
  return (
    <>
      <PageHeader title="Your profile" className="mb-2" />
      <SubNav label="Profile pages" links={[{ to: '/profile', label: 'Your details' }, { to: '/profile/sdk-guide', label: 'SDK guide' }]} />
    </>
  )
}
