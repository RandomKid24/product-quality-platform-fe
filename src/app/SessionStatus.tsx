import type { ApiError } from '@/api/client'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { RefreshIcon } from '@/components/ui/icons'
import { Spinner } from '@/components/ui/spinner'
import { FullPage } from '@/pages/FullPage'

export function Loading() {
  return (
    <FullPage>
      <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner /> Loading
      </div>
    </FullPage>
  )
}

/** GET session/ failed for a reason other than being signed out. */
export function SessionProblem({ error, retry }: { error: Error | ApiError; retry: () => void }) {
  return (
    <FullPage>
      <ErrorState title="Cannot open the app" description={error.message}>
        <Button onClick={retry}><RefreshIcon /> Try again</Button>
      </ErrorState>
    </FullPage>
  )
}
