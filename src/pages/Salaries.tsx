import { useState } from 'react'
import { useSalaries, type Salary, type SalaryRow } from '@/api/payroll'
import { LoadingRows } from '@/components/list'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { EditIcon, PlusIcon, UsersIcon } from '@/components/ui/icons'
import { formatDate, formatPay, todayInIndia } from '@/lib/format'
import { cn } from '@/lib/utils'
import { PayrollHeader } from '@/payroll/parts'
import { SalaryDialog } from '@/payroll/SalaryDialog'
import { MIXED, totalPay } from '@/payroll/totals'

const rateText = (rate: Salary) =>
  rate.monthly_salary ? `${formatPay(rate.monthly_salary, rate.currency)} a month` : `${formatPay(rate.daily_rate, rate.currency)} a day`

export function Salaries() {
  const salaries = useSalaries()
  const [open, setOpen] = useState<SalaryRow | null>(null)
  const data = salaries.data
  return (
    <div className="mx-auto max-w-3xl">
      <PayrollHeader />
      {!data ? (
        salaries.isError
          ? <ErrorState title="Could not load salaries" description={salaries.error.message}><Button onClick={() => void salaries.refetch()}>Try again</Button></ErrorState>
          : <LoadingRows label="Loading salaries" />
      ) : (
        <div className="grid gap-3">
          <p className="text-sm text-muted-foreground">
            This cycle, {formatDate(data.cycle_start)} to {formatDate(data.cycle_end)}: {data.working_days} working days of {data.cycle_days}. Expected gross {totalPay(data.cycle_gross, data.rows.flatMap((r) => (r.estimate && r.profile ? [r.profile] : [])))}.
          </p>
          <p className="text-xs text-muted-foreground">{MIXED}</p>
          <div className={cn(glass, 'overflow-hidden')}>
            {data.rows.length === 0 ? <EmptyState icon={<UsersIcon />} title="No one on the team yet" /> : (
              <ul aria-label="Salaries" className="divide-y">
                {data.rows.map((row) => (
                  <li key={row.person.id} aria-label={row.person.name} className="grid gap-2 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="grid min-w-0 gap-1">
                        <p className="flex flex-wrap items-center gap-2 font-medium">
                          {row.person.name} <span className="text-xs font-normal text-muted-foreground">{row.role}</span>
                          {row.profile && !row.profile.is_on_payroll && <Badge variant="outline">Not on payroll</Badge>}
                        </p>
                        <p className="text-sm">{row.profile ? `${rateText(row.profile)}, ${row.profile.effective_from > todayInIndia() ? 'starting' : 'from'} ${formatDate(row.profile.effective_from)}` : 'No salary set'}</p>
                        {row.profile && row.estimate && (
                          <p className="text-xs text-muted-foreground">This cycle so far: {formatPay(row.estimate.gross, row.profile.currency)} gross, {formatPay(row.estimate.deduction, row.profile.currency)} deducted, day rate {formatPay(row.estimate.daily_rate, row.profile.currency)}</p>
                        )}
                        {row.profile?.notes && <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{row.profile.notes}</p>}
                      </div>
                      <Button variant="outline" size="sm" className="pointer-coarse:h-11" aria-label={`${row.profile ? 'Change' : 'Set'} ${row.person.name}'s salary`} onClick={() => setOpen(row)}>
                        {row.profile ? <><EditIcon /> Change</> : <><PlusIcon /> Set salary</>}
                      </Button>
                    </div>
                    {row.history.length > 1 && (
                      <details className="text-sm">
                        <summary className="cursor-pointer text-muted-foreground pointer-coarse:py-2">All rates ({row.history.length})</summary>
                        <ul className="mt-1 grid gap-1">{row.history.map((rate) => <li key={rate.id}>From {formatDate(rate.effective_from)}: {rateText(rate)}</li>)}</ul>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      {open && <SalaryDialog row={open} onClose={() => setOpen(null)} />}
    </div>
  )
}
