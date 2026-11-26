import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { HomeIcon } from '@/components/ui/icons'
import { FullPage } from './FullPage'

export function NotFound() {
  return (
    <FullPage>
      <ErrorState code={404} title="Page not found" description="The address may be wrong, or the page may have moved.">
        <Button asChild>
          <Link to="/"><HomeIcon /> Go to home</Link>
        </Button>
      </ErrorState>
    </FullPage>
  )
}
