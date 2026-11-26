import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

export type Change = (changes: Record<string, string>, options?: { replace: boolean }) => void

export const TICKET_FILTER_KEYS = ['q', 'status', 'priority', 'type', 'product', 'assigned', 'overdue']

/** The filters in the page address. `keys` are the ones "Clear filters" empties. */
export function useListFilters(keys = TICKET_FILTER_KEYS) {
  const [params, setParams] = useSearchParams()
  /** Any change to the filters goes back to page 1. */
  const change: Change = useCallback(
    (changes, options) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.delete('page')
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value)
            else next.delete(key)
          }
          return next
        },
        { replace: options?.replace },
      )
    },
    [setParams],
  )
  const clear = () => change(Object.fromEntries(keys.map((key) => [key, ''])))
  return { params, change, clear }
}
