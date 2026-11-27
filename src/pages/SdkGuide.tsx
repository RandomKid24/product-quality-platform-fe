import { useSdkGuide } from '@/api/docs'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { SkeletonText } from '@/components/ui/skeleton'
import { Guide } from '@/docs/Guide'
import { ProfileHeader } from '@/profile/ProfileHeader'

export function SdkGuide() {
  const guide = useSdkGuide()
  return (
    <div className="mx-auto max-w-4xl">
      <ProfileHeader />
      {guide.data ? <Guide guide={guide.data} />
        : guide.isError ? <ErrorState title="Could not load the guide" description={guide.error.message}><Button onClick={() => void guide.refetch()}>Try again</Button></ErrorState>
        : <div role="status" aria-label="Loading the guide"><SkeletonText lines={8} /></div>}
    </div>
  )
}
