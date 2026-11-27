import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { isStatus } from '@/api/client'
import { runCsvUrl, useLockRun, useRun, useRuns } from '@/api/payroll'
import { LoadingRows } from '@/components/list'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { ChevronLeftIcon, DownloadIcon, EyeIcon, LockIcon, ReceiptIcon, UnlockIcon } from '@/components/ui/icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { formatDate, formatDateTime, formatPay } from '@/lib/format'
import { cn } from '@/lib/utils'
import { LockBadge, PayrollHeader } from '@/payroll/parts'
import { formatTotal, MIXED, totalPay } from '@/payroll/totals'
import { showError } from '@/tickets/notices'

export function PayRuns() {
  const runs = useRuns()
  const navigate = useNavigate()
  const data = runs.data
  const [picked, setPicked] = useState('')
  const month = picked || data?.cycles[0]?.month || ''
  return (
    <div className="mx-auto max-w-3xl">
      <PayrollHeader />
      {!data ? (
        runs.isError
          ? <ErrorState title="Could not load payroll" description={runs.error.message}><Button onClick={() => void runs.refetch()}>Try again</Button></ErrorState>
          : <LoadingRows label="Loading pay runs" />
      ) : (
        <div className="grid gap-3">
          <section aria-label="Choose a pay cycle" className={cn(glass, 'grid gap-2 p-4')}>
            <p className="text-sm">Current cycle: {formatDate(data.current_start)} to {formatDate(data.current_end)}. {data.has_current_run ? 'Payslips are created.' : 'No payslips yet.'}</p>
            <div className="flex flex-wrap gap-2">
              <Select value={month} onValueChange={setPicked}>
                <SelectTrigger aria-label="Pay cycle" className="w-72 max-w-full bg-card pointer-coarse:h-11"><SelectValue /></SelectTrigger>
                <SelectContent>{data.cycles.map((c) => <SelectItem key={c.month} value={c.month}>{c.label} · {c.status}</SelectItem>)}</SelectContent>
              </Select>
              <Button className="pointer-coarse:h-11" disabled={!month} onClick={() => void navigate(`/payroll/preview?month=${month}`)}><EyeIcon /> Preview pay</Button>
            </div>
          </section>
          <div className={cn(glass, 'overflow-hidden')}>
            {data.results.length === 0 ? <EmptyState icon={<ReceiptIcon />} title="No pay runs yet" description="Preview a cycle, then create its payslips." /> : (
              <ul aria-label="Pay runs" className="divide-y">
                {data.results.map((run) => (
                  <li key={run.id}>
                    <Link to={`/payroll/runs/${run.id}`} className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-secondary">
                      <span className="grid gap-1">
                        <span className="flex items-center gap-2 font-medium">{run.label} <LockBadge locked={run.is_locked} /></span>
                        <span className="text-xs text-muted-foreground">{run.working_days} working days</span>
                      </span>
                      <span className="grid text-right tabular-nums">
                        <span className="font-semibold">{formatTotal(run.total_gross)}</span>
                        <span className="text-xs text-muted-foreground">{formatTotal(run.total_deduction)} deducted</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {data.results.length > 0 && <p className="text-xs text-muted-foreground">{MIXED}</p>}
        </div>
      )}
    </div>
  )
}

export function PayRun() {
  const id = Number(useParams().id)
  const found = useRun(id)
  const lock = useLockRun(id)
  const data = found.data?.run.id === id ? found.data : undefined
  return (
    <div className="mx-auto max-w-3xl">
      <PayrollHeader />
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to="/payroll"><ChevronLeftIcon /> Pay runs</Link></Button>
      {isStatus(found.error, 404) ? (
        <EmptyState icon={<ReceiptIcon />} title="Pay run not found" />
      ) : !data ? (
        found.isError
          ? <ErrorState title="Could not load this pay run" description={found.error.message}><Button onClick={() => void found.refetch()}>Try again</Button></ErrorState>
          : <LoadingRows label="Loading the pay run" />
      ) : (
        <div className="grid gap-3">
          <section aria-label="Pay run" className={cn(glass, 'grid gap-2 p-4')}>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">{data.run.label}</h2>
              <LockBadge locked={data.run.is_locked} />
            </div>
            <p className="text-sm text-muted-foreground">{data.run.working_days} working days · created {formatDateTime(data.run.generated_at)}</p>
            <p className="text-sm">Gross {totalPay(data.run.total_gross, data.payslips)}, deducted {totalPay(data.run.total_deduction, data.payslips)}</p>
            <p className="text-xs text-muted-foreground">{MIXED}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="pointer-coarse:h-11" loading={lock.isPending}
                onClick={() => lock.mutate(!data.run.is_locked, { onSuccess: (run) => toast.success(run.is_locked ? 'Pay run locked' : 'Pay run unlocked'), onError: showError })}>
                {data.run.is_locked ? <><UnlockIcon /> Unlock</> : <><LockIcon /> Lock</>}
              </Button>
              <Button asChild variant="outline" className="pointer-coarse:h-11"><a href={runCsvUrl(id)} download><DownloadIcon /> Download CSV</a></Button>
              {!data.run.is_locked && (
                <Button asChild variant="ghost" className="pointer-coarse:h-11"><Link to={`/payroll/preview?month=${data.run.period_end.slice(0, 7)}`}><EyeIcon /> Preview again</Link></Button>
              )}
            </div>
          </section>
          {data.stale_count > 0 && (
            <Alert variant="info">
              {data.stale_count} {data.stale_count === 1 ? 'payslip is' : 'payslips are'} out of date: today's rules give other numbers.
              {data.run.is_locked ? ' The run is locked, so they stay as they are.' : ' Create the payslips again to update them.'}
            </Alert>
          )}
          <div className={cn(glass, 'overflow-hidden')}>
            {data.payslips.length === 0 ? <EmptyState icon={<ReceiptIcon />} title="No payslips in this run" /> : (
              <ul aria-label="Payslips" className="divide-y">
                {data.payslips.map((slip) => (
                  <li key={slip.id}>
                    <Link to={`/payroll/payslips/${slip.id}`} className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-secondary">
                      <span className="grid gap-1">
                        <span className="flex flex-wrap items-center gap-2 font-medium">{slip.user.name} {slip.stale && <Badge variant="danger">Out of date</Badge>}</span>
                        <span className="text-xs text-muted-foreground">{slip.payable_days} payable days · {formatPay(slip.deduction, slip.currency)} deducted</span>
                      </span>
                      <span className="grid text-right tabular-nums">
                        <span className="font-semibold">{formatPay(slip.gross, slip.currency)}</span>
                        {slip.stale && slip.gross_now !== null && <span className="text-xs text-destructive">Now {formatPay(slip.gross_now, slip.currency)}</span>}
                      </span>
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
