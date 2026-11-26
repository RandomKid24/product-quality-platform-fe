import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { HomeIcon, LockIcon } from '@/components/ui/icons'

export function NoAccess({ message }: { message: string }) {
  return (
    <ErrorState title="No access" description={message} icon={<LockIcon />}>
      <Button asChild variant="outline">
        <Link to="/"><HomeIcon /> Go to home</Link>
      </Button>
    </ErrorState>
  )
}
