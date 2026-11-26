import type { ErrorItem } from '@/api/errors'

/** What makes an error worth a second look, in words as well as colour. */
export function Flags({ error }: { error: ErrorItem }) {
  return (
    <>
      {error.is_regression && <span className="font-semibold text-destructive">Came back</span>}
      {error.new_in_release && <span className="font-semibold text-info">New in this release</span>}
      {error.rising && <span className="font-semibold text-warning">Rising</span>}
    </>
  )
}
