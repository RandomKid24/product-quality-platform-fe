import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError } from '@/api/client'
import { useDeleteTodo, useSetDone, useTodoBusy, type Todo } from '@/api/todos'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { CheckIcon, TrashIcon, XIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Priority } from '@/tickets/badges'
import { showError } from '@/tickets/notices'
import { PRIORITIES } from './priorities'

export function TodoRow({ todo, removed }: { todo: Todo; removed: () => void }) {
  const setDone = useSetDone(todo.id)
  const remove = useDeleteTodo(todo.id)
  const busy = useTodoBusy(todo.id)
  /** The time box text while finishing; null when it is closed. */
  const [time, setTime] = useState<string | null>(null)
  const [problem, setProblem] = useState('')
  const checkbox = useRef<HTMLButtonElement>(null)

  // The checkbox is disabled while saving, which drops keyboard focus. Give it back once it can take it.
  const refocus = useRef(false)
  useEffect(() => {
    if (!refocus.current || busy) return
    refocus.current = false
    checkbox.current?.focus()
  })

  const close = () => {
    refocus.current = true
    setTime(null)
    setProblem('')
  }
  // mutateAsync, not mutate: the reload can remove this row, and mutate drops its callbacks when that happens.
  const toggle = () => {
    if (todo.done) {
      refocus.current = true
      return void setDone.mutateAsync({ done: false }).catch(showError)
    }
    if (time !== null) return close()
    setTime(todo.suggested_time)
  }
  const finish = (event: FormEvent) => {
    event.preventDefault()
    setProblem('')
    setDone.mutateAsync({ done: true, hours: time!.trim() }).then(close, (error: Error) => {
      const field = error instanceof ApiError ? error.fields?.hours?.[0] : undefined
      if (field) setProblem(field)
      else showError(error)
    })
  }
  const level = PRIORITIES.find((p) => p.number === todo.priority)

  return (
    <li className="py-1">
      <div className="flex items-start gap-1">
        <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
          <Checkbox ref={checkbox} checked={todo.done} disabled={busy} onCheckedChange={toggle} aria-label={`Done: ${todo.text}`} className="size-5" />
        </label>
        <div className="min-w-0 flex-1 py-3">
          <p className={cn('text-sm [overflow-wrap:anywhere]', todo.done && 'text-muted-foreground line-through')}>{todo.text}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {level && <Priority value={level.value} options={PRIORITIES} />}
            {todo.due && (
              <span className={cn(todo.is_overdue && 'font-semibold text-destructive')}>
                {todo.is_overdue ? 'Overdue, due' : 'Due'} {formatDate(todo.due)}
              </span>
            )}
            {todo.done && todo.hours_spent !== null && <span>Time: {todo.hours_spent} hours</span>}
          </p>
        </div>
        <Button variant="ghost" size="icon" className="size-11 shrink-0 text-muted-foreground hover:text-destructive" loading={remove.isPending} disabled={busy}
          aria-label={`Delete: ${todo.text}`} onClick={() => void remove.mutateAsync().then(removed, showError)}>
          {!remove.isPending && <TrashIcon />}
        </Button>
      </div>
      {time !== null && !todo.done && (
        <form onSubmit={finish} onKeyDown={(e) => e.key === 'Escape' && close()} className="mb-2 ml-12 grid gap-2 rounded-lg border bg-card p-3">
          <Field label="Time spent" error={problem || undefined} hint="Optional: only the time you spent today, like 1h 30m, 45m or 1.5. It goes on today's DSR.">
            <Input autoFocus value={time} onChange={(e) => setTime(e.target.value)} className="max-w-40" autoComplete="off" />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" className="pointer-coarse:h-11" loading={setDone.isPending}>{!setDone.isPending && <CheckIcon />} Mark done</Button>
            <Button type="button" variant="ghost" size="sm" className="pointer-coarse:h-11" onClick={close}><XIcon /> Cancel</Button>
          </div>
        </form>
      )}
    </li>
  )
}
