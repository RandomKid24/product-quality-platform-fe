import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { isStatus } from '@/api/client'
import { useGenerate, usePayPreview } from '@/api/payroll'
import { listQuery } from '@/api/tickets'
import { LoadingRows } from '@/components/list'
import { Alert } from '@/components/ui/alert'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { FileCheckIcon, UsersIcon } from '@/components/ui/icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { formatDate, formatPay } from '@/lib/format'
import { cn } from '@/lib/utils'
import { PayrollHeader } from '@/payroll/parts'
import { MIXED, totalPay } from '@/payroll/totals'
import { showError } from '@/tickets/notices'

export function PayPreview() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const preview = usePayPreview(listQuery(params, ['month']))
  const generate = useGenerate()
  const [asking, setAsking] = useState(false)
  const data = preview.data
  const replaces = !!data?.run_id
  // While the last cycle's rows are still on screen, nothing may be created from them.
  const stale = preview.isPlaceholderData
  const label = data?.cycles.find((c) => c.month === data.month)?.label ?? data?.month ?? ''

  return (
    <div className="mx-auto max-w-3xl">
      <PayrollHeader />
      {!data ? (
        preview.isError
          ? <ErrorState title="Could not load the preview" description={preview.error.message}><Button onClick={() => void preview.refetch()}>Try again</Button></ErrorState>
          : <LoadingRows label="Loading the preview" />
      ) : (
        <div className="grid gap-3">
          <section aria-label="Preview" className={cn(glass, 'grid gap-2 p-4')}>
            <Select value={params.get('month') ?? data.month} onValueChange={(month) => setParams({ month })}>
              <SelectTrigger aria-label="Pay cycle" className="w-72 max-w-full bg-card pointer-coarse:h-11"><SelectValue /></SelectTrigger>
              <SelectContent>{data.cycles.map((c) => <SelectItem key={c.month} value={c.month}>{c.label} · {c.status}</SelectItem>)}</SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">{formatDate(data.period_start)} to {formatDate(data.period_end)} · {data.working_days} working days. A preview saves nothing.</p>
            <p className="text-sm">Gross {totalPay(data.total_gross, data.rows)}, deducted {totalPay(data.total_deduction, data.rows)}, expenses repaid {totalPay(data.total_repaid, data.rows)}</p>
            <p className="text-xs text-muted-foreground">{MIXED}</p>
          </section>
          {data.run_id && (
            <Alert variant="info">
              {data.run_locked ? 'Payslips for this cycle are locked.' : 'Payslips for this cycle already exist. Creating them again replaces them.'}{' '}
              <Link to={`/payroll/runs/${data.run_id}`} className="font-medium underline underline-offset-4">Open the pay run</Link>
            </Alert>
          )}
          {!data.run_locked && data.rows.length > 0 && (
            <Button className="justify-self-start pointer-coarse:h-11" loading={generate.isPending} disabled={stale || generate.isPending} onClick={() => setAsking(true)}>
              <FileCheckIcon /> {replaces ? 'Replace payslips' : 'Create payslips'}
            </Button>
          )}
          <div className={cn(glass, 'overflow-hidden', stale && 'opacity-60')}>
            {data.rows.length === 0 ? <EmptyState icon={<UsersIcon />} title="No one to pay in this cycle" description="Add salaries under Salaries." /> : (
              <ul aria-label="What each person would get" className="divide-y">
                {data.rows.map((row) => (
                  <li key={row.person.id} aria-label={row.person.name} className="grid gap-1 p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-medium">{row.person.name}</p>
                      <p className="font-semibold tabular-nums">{formatPay(row.gross, row.currency)}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {row.payable_days} of {row.pay_days} days payable at {formatPay(row.daily_rate, row.currency)}{row.joined_on && `, joined ${formatDate(row.joined_on)}`} · {row.paid_leave_days} paid leave, {row.unpaid_leave_days} unpaid
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Late: {row.late_half_days} half days, {formatPay(row.late_penalty, row.currency)} charged · {formatPay(row.deduction, row.currency)} deducted · {formatPay(row.reimbursement, row.currency)} expenses
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <AlertDialog open={asking} onOpenChange={setAsking} destructive={replaces}
            title={replaces ? 'Replace the payslips?' : 'Create the payslips?'}
            description={replaces
              ? `${label}: the payslips already created for this cycle are deleted and made again from today's records.`
              : `${label}: payslips are saved for ${data.rows.length} ${data.rows.length === 1 ? 'person' : 'people'}.`}
            confirmLabel={replaces ? 'Replace' : 'Create'}
            onConfirm={() => generate.mutate(data.month, {
              onSuccess: (made) => {
                toast.success(replaces ? 'Payslips replaced' : 'Payslips created')
                void navigate(`/payroll/runs/${made.run.id}`)
              },
              // A 409 says the run is locked; the preview reloads and takes the button away.
              onError: showError,
            })} />
          {generate.error && !isStatus(generate.error, 409) && <Alert variant="danger">{generate.error.message}</Alert>}
        </div>
      )}
    </div>
  )
}
