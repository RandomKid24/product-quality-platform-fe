import { Link, useNavigate } from 'react-router'
import { useAddExpense, useLedger } from '@/api/expenses'
import { useSession } from '@/api/session'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { ChevronLeftIcon, PlusIcon } from '@/components/ui/icons'
import { SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { ExpenseForm } from '@/expenses/ExpenseForm'
import { todayInIndia } from '@/lib/format'
import { cn } from '@/lib/utils'

export function NewExpense() {
  const ledger = useLedger('')
  const me = useSession().data?.user.id
  const add = useAddExpense()
  const navigate = useNavigate()
  const people = ledger.data?.people

  return (
    <div className="mx-auto max-w-2xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to="/expenses"><ChevronLeftIcon /> Expenses</Link></Button>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Add expense</h1>
      {ledger.isError ? (
        <ErrorState title="Could not open the form" description={ledger.error.message}><Button onClick={() => void ledger.refetch()}>Try again</Button></ErrorState>
      ) : !people ? (
        <div role="status" aria-label="Loading the form" className={cn(glass, 'p-4')}><SkeletonText lines={5} /></div>
      ) : (
        <div className={cn(glass, 'p-4 sm:p-6')}>
          <ExpenseForm
            defaults={{ amount: '', paid_by: people.some((p) => p.id === me) ? String(me) : '', date: todayInIndia(), category: 'tea', category_other: '', note: '' }}
            people={people}
            submit={<><PlusIcon /> Add expense</>}
            onSave={async (all) => {
              const made = await add.mutateAsync(all)
              toast.success('Expense added')
              void navigate(`/expenses/${made.id}`, { replace: true })
            }}
          />
        </div>
      )}
    </div>
  )
}
