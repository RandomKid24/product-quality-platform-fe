import type { Expense } from '@/api/expenses'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/format'

/** Where the money stands. */
export function ExpenseTags({ expense }: { expense: Expense }) {
  return (
    <span className="flex flex-wrap gap-1">
      {expense.on_payslip ? <Badge variant="success">On a payslip</Badge>
        : expense.repaid_on ? <Badge variant="success">Paid back {formatDate(expense.repaid_on)}</Badge>
        : expense.to_salary ? <Badge variant="info">On next salary</Badge>
        : <Badge variant="outline">Not paid back</Badge>}
    </span>
  )
}
