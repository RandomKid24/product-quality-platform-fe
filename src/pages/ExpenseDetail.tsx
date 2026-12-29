import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { isStatus } from '@/api/client'
import { useAddComment, useDeleteComment, useDeleteExpense, useEditExpense, useExpense, useForgetExpense, useLedger, useSetRepaid, useSetSalary, type Expense, type ExpenseComment } from '@/api/expenses'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CheckIcon, ChevronLeftIcon, EditIcon, ReceiptIcon, SendIcon, TrashIcon, UndoIcon, WalletIcon } from '@/components/ui/icons'
import { Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { ExpenseForm } from '@/expenses/ExpenseForm'
import { splitItems } from '@/expenses/items'
import { ExpenseTags } from '@/expenses/Tags'
import { formatDate, formatDateTime, formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'
import { showError } from '@/tickets/notices'

const ACTION = 'bg-card pointer-coarse:h-11'

function EditDialog({ expense, onClose }: { expense: Expense; onClose: () => void }) {
  const people = useLedger('').data?.people
  const edit = useEditExpense(expense.id)
  // Whoever paid stays choosable, even if the list no longer offers them.
  const choices = people && (people.some((p) => p.id === expense.paid_by.id) ? people : [...people, expense.paid_by])
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit expense</DialogTitle>
          <DialogDescription>{formatMoney(expense.amount)}, {formatDate(expense.date)}</DialogDescription>
        </DialogHeader>
        {!choices ? <div role="status" aria-label="Loading the form"><SkeletonText lines={4} /></div> : (
          <ExpenseForm
            defaults={{ amount: expense.amount, paid_by: String(expense.paid_by.id), date: expense.date, category: expense.category, category_other: expense.category_other, note: expense.note }}
            people={choices}
            submit={<><CheckIcon /> Save</>}
            onSave={async (_, changed) => {
              if (Object.keys(changed).length) {
                await edit.mutateAsync(changed)
                toast.success('Expense saved')
              }
              onClose()
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function Comments({ id, comments }: { id: number; comments: ExpenseComment[] }) {
  const add = useAddComment(id)
  const remove = useDeleteComment(id)
  const [text, setText] = useState('')
  const [deleting, setDeleting] = useState<ExpenseComment | null>(null)
  const problem = add.error?.message
  return (
    <section aria-labelledby="comments" className={cn(glass, 'grid gap-3 p-4')}>
      <h2 id="comments" className="text-base font-semibold">Comments</h2>
      {comments.length === 0 ? <p className="text-sm text-muted-foreground">No comments yet.</p> : (
        <ul className="divide-y">
          {comments.map((c) => (
            <li key={c.id} className="flex flex-wrap items-start gap-2 py-2">
              <div className="min-w-0 flex-1 basis-48">
                <p className="text-xs text-muted-foreground">{c.author?.name ?? 'Someone who has left'} · {formatDateTime(c.created_at)}</p>
                <p className="text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{c.body}</p>
              </div>
              {c.can_delete && <Button variant="ghost" size="sm" className="pointer-coarse:h-11" disabled={remove.isPending} onClick={() => setDeleting(c)}><TrashIcon /> Delete</Button>}
            </li>
          ))}
        </ul>
      )}
      <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); add.mutate(text, { onSuccess: () => setText('') }) }}>
        <Field label="Add a comment" error={problem}><Textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} className="bg-card" /></Field>
        <div><Button type="submit" disabled={!text.trim() || add.isPending} className="pointer-coarse:h-11"><SendIcon /> Comment</Button></div>
      </form>
      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)} title="Delete this comment?" confirmLabel="Delete" destructive
        onConfirm={() => deleting && remove.mutate(deleting.id, { onError: showError })} />
    </section>
  )
}

function Actions({ expense }: { expense: Expense }) {
  const salary = useSetSalary(expense.id)
  const repaid = useSetRepaid(expense.id)
  const remove = useDeleteExpense()
  const forget = useForgetExpense()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const off = expense.on_payslip || salary.isPending || repaid.isPending || remove.isPending
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className={ACTION} disabled={off} onClick={() => salary.mutate(!expense.to_salary, { onError: showError })}>
          <WalletIcon /> {expense.to_salary ? 'Take off salary' : 'Add to salary'}
        </Button>
        <Button variant="outline" className={ACTION} disabled={off} onClick={() => repaid.mutate(!expense.repaid_on, { onError: showError })}>
          {expense.repaid_on ? <><UndoIcon /> Not paid back</> : <><CheckIcon /> Mark paid back</>}
        </Button>
        <Button variant="outline" className={ACTION} disabled={off} onClick={() => setEditing(true)}><EditIcon /> Edit</Button>
        <Button variant="outline" className={ACTION} disabled={off} onClick={() => setConfirming(true)}><TrashIcon /> Delete</Button>
      </div>
      {expense.on_payslip && <Alert>This expense is on a payslip, so it cannot be changed.</Alert>}
      {editing && <EditDialog expense={expense} onClose={() => setEditing(false)} />}
      <AlertDialog open={confirming} onOpenChange={setConfirming} title="Delete this expense?" description={`${formatMoney(expense.amount)}, ${formatDate(expense.date)}. Its comments go too.`} confirmLabel="Delete" destructive
        onConfirm={() => remove.mutate(expense.id, {
          // Leave first, then drop its data, so the page does not ask for an expense that is gone.
          onSuccess: async () => {
            toast.success('Expense deleted')
            await navigate('/expenses', { replace: true })
            forget(expense.id)
          },
          onError: showError,
        })} />
    </>
  )
}

/** The note, or the costs one by one when it lists several. */
function Note({ expense }: { expense: Expense }) {
  const items = splitItems(expense.amount, expense.note)
  if (!expense.note) return null
  if (items.length === 1) return <p className="text-sm [overflow-wrap:anywhere]">{expense.note}</p>
  return (
    <ul aria-label="Costs" className="max-w-md divide-y text-sm">
      {items.map((item, i) => (
        <li key={i} className="flex justify-between gap-3 py-2">
          <span className="min-w-0 [overflow-wrap:anywhere]">{item.what}</span>
          <span className="font-semibold">{formatMoney(item.amount.replaceAll(',', ''))}</span>
        </li>
      ))}
    </ul>
  )
}

export function ExpenseDetail() {
  const id = Number(useParams().id)
  const detail = useExpense(id)
  const data = detail.data
  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to="/expenses"><ChevronLeftIcon /> Expenses</Link></Button>
      {isStatus(detail.error, 404) ? (
        <EmptyState icon={<ReceiptIcon />} title="Expense not found" description="It may have been deleted." />
      ) : !data ? (
        detail.isError
          ? <ErrorState title="Could not load this expense" description={detail.error.message}><Button onClick={() => void detail.refetch()}>Try again</Button></ErrorState>
          : <div role="status" aria-label="Loading the expense" className={cn(glass, 'p-4')}><SkeletonText lines={5} /></div>
      ) : (
        <div className="grid gap-3">
          <section aria-label="Expense" className={cn(glass, 'grid gap-3 p-4')}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h1 className="min-w-0 text-2xl font-semibold tracking-tight tabular-nums">{formatMoney(data.expense.amount)}</h1>
              <ExpenseTags expense={data.expense} />
            </div>
            <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{data.expense.label} · {formatDate(data.expense.date)} · paid by {data.expense.paid_by.name}</p>
            <Note expense={data.expense} />
            <Actions expense={data.expense} />
          </section>
          <Comments id={id} comments={data.comments} />
        </div>
      )}
    </div>
  )
}
