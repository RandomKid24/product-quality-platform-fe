import { useState } from 'react'
import { useAddExpense, useLedger } from '@/api/expenses'
import { useSession } from '@/api/session'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { ErrorState } from '@/components/ui/error-state'
import { PlusIcon } from '@/components/ui/icons'
import { SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { todayInIndia } from '@/lib/format'
import { ExpenseForm } from './ExpenseForm'

/** Only on screen while the box is open, so each opening starts with an empty form. */
function Body({ done }: { done: () => void }) {
  const ledger = useLedger('')
  const me = useSession().data?.user.id
  const add = useAddExpense()
  const people = ledger.data?.people

  if (ledger.isError)
    return <ErrorState title="Could not open the form" description={ledger.error.message}><Button onClick={() => void ledger.refetch()}>Try again</Button></ErrorState>
  if (!people) return <div role="status" aria-label="Loading the form"><SkeletonText lines={5} /></div>
  return (
    <ExpenseForm
      defaults={{ amount: '', paid_by: people.some((p) => p.id === me) ? String(me) : '', date: todayInIndia(), category: 'tea', category_other: '', note: '' }}
      people={people}
      submit={<><PlusIcon /> Add expense</>}
      onSave={async (all) => {
        await add.mutateAsync(all)
        toast.success('Expense added')
        done()
      }}
    />
  )
}

export function AddExpense() {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button className="pointer-coarse:h-11"><PlusIcon /> Add expense</Button></DialogTrigger>
      {/* A stray click outside must not throw away what was typed. */}
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto" onInteractOutside={(event) => event.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Add expense</DialogTitle>
          <DialogDescription>Record what was spent and who paid.</DialogDescription>
        </DialogHeader>
        <Body done={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
