import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { isStatus } from '@/api/client'
import { useDeletePayslip, useMyPayslips, usePayslip } from '@/api/payroll'
import { LoadingRows } from '@/components/list'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { ChevronLeftIcon, ReceiptIcon, TrashIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/toast'
import { formatDate, formatPay } from '@/lib/format'
import { cn } from '@/lib/utils'
import { LockBadge, PayrollHeader } from '@/payroll/parts'
import { PayslipView } from '@/payroll/PayslipView'
import { showError } from '@/tickets/notices'

export function MyPayslips() {
  const mine = useMyPayslips()
  const data = mine.data
  return (
    <div className="mx-auto max-w-3xl">
      <PayrollHeader />
      {!data ? (
        mine.isError
          ? <ErrorState title="Could not load your payslips" description={mine.error.message}><Button onClick={() => void mine.refetch()}>Try again</Button></ErrorState>
          : <LoadingRows label="Loading your payslips" />
      ) : (
        <div className="grid gap-3">
          <p className="text-sm text-muted-foreground">
            This pay cycle: {formatDate(data.cycle_start)} to {formatDate(data.cycle_end)}.{!data.on_payroll && ' You are not on the payroll right now.'}
          </p>
          <div className={cn(glass, 'overflow-hidden')}>
            {data.results.length === 0 ? <EmptyState icon={<ReceiptIcon />} title="No payslips yet" description="They appear after payroll is created." /> : (
              <ul aria-label="Your payslips" className="divide-y">
                {data.results.map((slip) => (
                  <li key={slip.id}>
                    <Link to={`/payroll/me/${slip.id}`} className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-secondary">
                      <span className="font-medium">{slip.run.label}</span>
                      <span className="font-semibold tabular-nums">{formatPay(slip.gross, slip.currency)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/** One payslip: your own (`own`), or anyone's for owners and admins. */
export function PayslipPage({ own = false }: { own?: boolean }) {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const found = usePayslip(id, own)
  const remove = useDeletePayslip()
  const [asking, setAsking] = useState(false)
  const slip = found.data?.id === id ? found.data : undefined
  const back = own ? { to: '/payroll/me', label: 'My payslips' } : slip ? { to: `/payroll/runs/${slip.run.id}`, label: slip.run.label } : { to: '/payroll', label: 'Pay runs' }
  return (
    <div className="mx-auto max-w-3xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to={back.to}><ChevronLeftIcon /> {back.label}</Link></Button>
      <h1 className="mb-3 text-2xl font-semibold tracking-tight">Payslip</h1>
      {isStatus(found.error, 404) ? (
        <EmptyState icon={<ReceiptIcon />} title="Payslip not found" description="It may have been replaced or deleted." />
      ) : !slip ? (
        found.isError
          ? <ErrorState title="Could not load this payslip" description={found.error.message}><Button onClick={() => void found.refetch()}>Try again</Button></ErrorState>
          : <LoadingRows label="Loading the payslip" />
      ) : (
        <div className="grid gap-3">
          <PayslipView slip={slip} />
          {!own && (
            <div className="flex flex-wrap items-center gap-3">
              <LockBadge locked={slip.run.is_locked} />
              {slip.run.is_locked
                ? <p className="text-sm text-muted-foreground">Unlock the pay run to delete this payslip.</p>
                : <Button variant="outline" className="pointer-coarse:h-11" loading={remove.isPending} onClick={() => setAsking(true)}><TrashIcon /> Delete payslip</Button>}
            </div>
          )}
          <AlertDialog open={asking} onOpenChange={setAsking} destructive title="Delete this payslip?" confirmLabel="Delete"
            description={`${slip.user.name}, ${slip.run.label}. Any expenses it repaid go back to unpaid.`}
            onConfirm={() => remove.mutate(slip.id, {
              onSuccess: () => {
                toast.success('Payslip deleted')
                void navigate(`/payroll/runs/${slip.run.id}`, { replace: true })
              },
              onError: showError,
            })} />
        </div>
      )}
    </div>
  )
}
