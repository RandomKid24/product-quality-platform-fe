import { SubNav } from '@/components/SubNav'

export function ProfileHeader() {
  return (
    <>
      <h1 className="mb-3 text-2xl font-semibold tracking-tight">Your profile</h1>
      <SubNav label="Profile pages" links={[{ to: '/profile', label: 'Your details' }, { to: '/profile/sdk-guide', label: 'SDK guide' }]} />
    </>
  )
}
