import { useState } from 'react'
import { ApiError } from '@/api/client'
import { useAddAllSuggestions, useAddSuggestion, useSuggestions, type Suggestion, type Who } from '@/api/dsr'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { PlusIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { showError } from '@/tickets/notices'

function Row({ suggestion, who }: { suggestion: Suggestion; who: Who }) {
  const add = useAddSuggestion()
  const [hours, setHours] = useState(suggestion.hours)
  const [problem, setProblem] = useState('')
  const id = `hours-${suggestion.ticket_id}`
  const send = () => {
    setProblem('')
    add.mutate({ ...who, ticket_id: suggestion.ticket_id, hours }, {
      onError: (error) => setProblem((error instanceof ApiError && Object.values(error.fields ?? {}).flat().join(' ')) || error.message),
    })
  }
  return (
    <li aria-label={suggestion.key} className="flex flex-wrap items-end gap-x-3 gap-y-2 p-4">
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-sm [overflow-wrap:anywhere]"><span className="font-semibold">{suggestion.key}</span> {suggestion.title}</p>
        <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{[suggestion.did, suggestion.product].filter(Boolean).join(' · ')}</p>
        {problem && <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-destructive">{problem}</p>}
      </div>
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); send() }}>
        <label htmlFor={id} className="sr-only">Time for {suggestion.key}</label>
        <Input id={id} value={hours} onChange={(e) => setHours(e.target.value)} autoComplete="off" className="w-24 bg-card pointer-coarse:h-11" aria-describedby={problem ? `${id}-error` : undefined} />
        <Button type="submit" variant="outline" size="sm" className="bg-card pointer-coarse:h-11" disabled={add.isPending || !hours.trim()} aria-label={`Add ${suggestion.key}`}><PlusIcon /> Add</Button>
      </form>
    </li>
  )
}

/** Tickets worked on that day that are not on the sheet yet. */
export function Suggestions({ query, who, today }: { query: string; who: Who; today: boolean }) {
  const list = useSuggestions(query, true)
  const addAll = useAddAllSuggestions()
  const rows = list.data?.suggestions
  return (
    <section aria-labelledby="suggestions" className={cn(glass, 'overflow-hidden')}>
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 pb-0">
        <h2 id="suggestions" className="text-base font-semibold">From your tickets</h2>
        {/* "Add all" is for today only; the server has no day for it. */}
        {today && !!rows?.length && (
          <Button variant="outline" size="sm" className="bg-card pointer-coarse:h-11" disabled={addAll.isPending}
            onClick={() => addAll.mutate(who.user_id ? { user_id: who.user_id } : {}, { onSuccess: (r) => toast.success(r.message), onError: showError })}>
            <PlusIcon /> Add all
          </Button>
        )}
      </div>
      {list.isError ? (
        <ErrorState title="Could not load ticket suggestions" description={list.error.message}><Button onClick={() => void list.refetch()}>Try again</Button></ErrorState>
      ) : !rows ? (
        <div role="status" aria-label="Loading suggestions" className="p-4"><SkeletonText lines={2} /></div>
      ) : rows.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">No tickets left to add for this day.</p>
      ) : (
        <ul className="divide-y">{rows.map((s) => <Row key={`${query}-${s.ticket_id}`} suggestion={s} who={who} />)}</ul>
      )}
    </section>
  )
}
