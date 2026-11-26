import { useRouteError } from 'react-router'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { NoAccess } from './NoAccess'
import { FullPage } from './FullPage'

export function RouteError() {
  const error = useRouteError()
  if (error instanceof ApiError && error.status === 403) return <FullPage><NoAccess message={error.message} /></FullPage>
  return (
    <FullPage>
      <ErrorState
        title="Something went wrong"
        description={error instanceof ApiError ? error.message : 'Reload the page to try again.'}
      >
        <Button onClick={() => window.location.reload()}>Reload page</Button>
      </ErrorState>
    </FullPage>
  )
}
