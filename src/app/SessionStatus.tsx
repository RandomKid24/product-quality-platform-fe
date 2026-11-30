import { useEffect, useRef, useState } from 'react'
import { isStatus, type ApiError } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CopyButton } from '@/components/ui/copy-button'
import { ErrorState } from '@/components/ui/error-state'
import { RefreshIcon, ServerIcon, WifiOffIcon } from '@/components/ui/icons'
import { Spinner } from '@/components/ui/spinner'
import { toast } from '@/components/ui/toast'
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

/** Seconds before each automatic try; the last one repeats. Never under 5: signed out is limited to 20 requests a minute. */
const WAITS = [5, 10, 20, 30]
const START_BACKEND = 'venv/bin/python manage.py runserver 8010'

/**
 * The error to show for the session. While a failed request is being asked again the query has no error,
 * so the last one is kept: the problem screen stays up instead of flashing "Loading".
 */
export function useHeldError({ error, data, isFetching }: { error: Error | null; data: unknown; isFetching: boolean }) {
  const [last, setLast] = useState(error)
  if (error && error !== last) setLast(error)
  return error ?? (isFetching && !data ? last : null)
}

/** GET session/ failed for a reason other than being signed out. */
export function SessionProblem({ error, retry, busy }: { error: Error | ApiError; retry: () => void; busy: boolean }) {
  // No answer at all, or a gateway saying there is none. Only these are tried again without being asked.
  const unreachable = isStatus(error, 0, 502, 503, 504)
  const offline = unreachable && !navigator.onLine
  const status = 'status' in error ? error.status : 0
  const [tries, setTries] = useState(0)
  const [left, setLeft] = useState(WAITS[0]!)
  const again = useRef(retry)
  useEffect(() => { again.current = retry })

  useEffect(() => {
    if (!unreachable || busy) return
    const timer = setTimeout(() => {
      if (left > 1) return setLeft(left - 1)
      setLeft(WAITS[Math.min(tries + 1, WAITS.length - 1)]!)
      setTries(tries + 1)
      again.current()
    }, 1000)
    return () => clearTimeout(timer)
  }, [unreachable, busy, left, tries])

  useEffect(() => {
    if (!unreachable) return
    const back = () => again.current()
    window.addEventListener('online', back)
    return () => window.removeEventListener('online', back)
  }, [unreachable])

  return (
    <FullPage>
      <div className="grid w-full max-w-md justify-items-center">
        <ErrorState
          className="py-0"
          icon={offline ? <WifiOffIcon /> : unreachable ? <ServerIcon /> : undefined}
          title={offline ? 'You are offline' : unreachable ? 'Cannot reach the server' : 'Cannot open the app'}
          description={
            offline ? 'Check your internet connection. The app will try again when you are back.'
              : unreachable ? 'The server is not answering. It may be restarting, or your connection may have dropped.'
              : error.message
          }
        >
          <Button onClick={retry} loading={busy} className="pointer-coarse:h-11">
            {!busy && <RefreshIcon />} {unreachable ? 'Try now' : 'Try again'}
          </Button>
        </ErrorState>
        {/* Not announced: a count read out every second would drown everything else. */}
        {unreachable && <p aria-live="off" className="mt-3 text-xs text-muted-foreground">{busy ? 'Trying again…' : `Trying again in ${left}s`}</p>}
        {unreachable && !offline && import.meta.env.DEV && (
          <Card className="mt-8 grid w-full gap-2 p-4">
            <p className="text-xs text-muted-foreground">Development only. Start the backend in its folder:</p>
            <div className="flex items-center gap-2 rounded-md bg-muted p-2">
              <code className="min-w-0 flex-1 font-mono text-xs [overflow-wrap:anywhere]">{START_BACKEND}</code>
              <CopyButton value={START_BACKEND} className="pointer-coarse:size-11" onFail={() => toast.error('Could not copy. Select the text instead.')} />
            </div>
          </Card>
        )}
        {unreachable && status > 0 && <p className="mt-4 text-xs text-muted-foreground">Error {status}</p>}
      </div>
    </FullPage>
  )
}
