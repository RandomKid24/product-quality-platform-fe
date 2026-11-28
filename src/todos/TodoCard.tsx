import { useRef, useState } from 'react'
import { useClearDone, useTodos } from '@/api/todos'
import { LoadingRows } from '@/components/list'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CheckSquareIcon, TrashIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { showError } from '@/tickets/notices'
import { AddTodo } from './AddTodo'
import { TodoRow } from './TodoRow'

export function TodoCard() {
  const query = useTodos()
  const clear = useClearDone()
  const [asking, setAsking] = useState(false)
  const todos = query.data?.todos
  const open = todos?.filter((t) => !t.done).length ?? 0
  const done = (todos?.length ?? 0) - open
  const heading = useRef<HTMLHeadingElement>(null)

  const confirm = () =>
    clear.mutate(undefined, {
      onError: showError,
      onSuccess: ({ deleted }) => {
        toast.success(`${deleted} ${deleted === 1 ? 'to-do' : 'to-dos'} deleted.`)
        heading.current?.focus() // the button that was pressed is gone
      },
    })

  return (
    <section aria-labelledby="todos" className={cn(glass, 'grid content-start gap-4 p-4 nav:p-5')}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 id="todos" ref={heading} tabIndex={-1} className="flex items-center gap-2 text-base font-semibold">
          <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary"><CheckSquareIcon className="size-4" /></span>To-dos
        </h2>
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {todos && todos.length > 0 && `${open} open, ${done} done. Only you can see these.`}
        </p>
        {done > 0 && (
          <Button variant="ghost" size="sm" className="ml-auto pointer-coarse:h-11" loading={clear.isPending} onClick={() => setAsking(true)}>
            {!clear.isPending && <TrashIcon />} Clear done
          </Button>
        )}
      </div>
      <AddTodo />
      {query.isError ? (
        <ErrorState title="Could not load your to-dos" description={query.error.message}>
          <Button onClick={() => void query.refetch()}>Try again</Button>
        </ErrorState>
      ) : !todos ? (
        <LoadingRows label="Loading to-dos" />
      ) : todos.length === 0 ? (
        <EmptyState icon={<CheckSquareIcon />} title="No to-dos yet" description="Add the first thing you need to do. Only you can see this list." />
      ) : (
        <ul tabIndex={0} aria-label="To-do list" className="max-h-80 divide-y overflow-y-auto">
          {todos.map((todo) => <TodoRow key={todo.id} todo={todo} removed={() => heading.current?.focus()} />)}
        </ul>
      )}
      <AlertDialog open={asking} onOpenChange={setAsking} destructive title="Delete all done to-dos?"
        description="Every done to-do is deleted, from all your companies. This cannot be undone." confirmLabel="Delete done to-dos" onConfirm={confirm} />
    </section>
  )
}
