import { useState } from 'react'
import { useCancelLeave, useMyLeave, type LeaveItem } from '@/api/leave'
import { listQuery } from '@/api/tickets'
import { LoadingRows } from '@/components/list'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CalendarDaysIcon, XIcon } from '@/components/ui/icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { todayInIndia } from '@/lib/format'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { ApplyForm } from '@/leave/ApplyForm'
import { LeaveFacts, LeaveHeader, StatusBadge } from '@/leave/parts'
import { dateRange } from '@/leave/words'
import { showError } from '@/tickets/notices'

export function Leave() {
  const { params, change } = useListFilters([])
  const mine = useMyLeave(listQuery(params, ['year']))
  const cancel = useCancelLeave()
  const [cancelling, setCancelling] = useState<LeaveItem | null>(null)
  const data = mine.data
  const thisYear = Number(todayInIndia().slice(0, 4))
  const years = [...new Set([thisYear + 1, thisYear, thisYear - 1, thisYear - 2, data?.year ?? thisYear])].sort((a, b) => b - a)

  return (
    <div className="mx-auto max-w-4xl">
      <LeaveHeader />
      {mine.isError ? (
        <ErrorState title="Could not load your leave" description={mine.error.message}><Button onClick={() => void mine.refetch()}>Try again</Button></ErrorState>
      ) : !data ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading your leave" /></div>
      ) : (
        <div aria-busy={mine.isPlaceholderData} className={cn('grid gap-3', mine.isPlaceholderData && 'opacity-60')}>
          <section aria-labelledby="balances" className={cn(glass, 'grid gap-3 p-4')}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="balances" className="text-base font-semibold">Balances</h2>
              <Select value={String(data.year)} onValueChange={(year) => change({ year: Number(year) === thisYear ? '' : year })}>
                <SelectTrigger aria-label="Year" className="w-28 bg-card pointer-coarse:h-11"><SelectValue /></SelectTrigger>
                <SelectContent>{years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {data.balances.length === 0 ? <p className="text-sm text-muted-foreground">No leave types are set up yet.</p> : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {data.balances.map((b) => (
                  <li key={b.policy.id} aria-label={b.policy.name} className="rounded-lg border bg-card p-3 text-sm">
                    <p className="font-semibold [overflow-wrap:anywhere]">{b.policy.name}{!b.policy.is_paid && <span className="font-normal text-muted-foreground"> (unpaid)</span>}</p>
                    <p>{b.remaining !== null ? `${b.remaining} of ${b.limit} paid days left` : 'No yearly limit'}</p>
                    <p className="text-muted-foreground">{b.approved} used · {b.pending} waiting</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {data.balances.length > 0 && (
            <section aria-labelledby="apply" className={cn(glass, 'grid gap-3 p-4')}>
              <h2 id="apply" className="text-base font-semibold">Request leave</h2>
              <ApplyForm balances={data.balances} />
            </section>
          )}
          <section aria-labelledby="requests" className={cn(glass, 'overflow-hidden')}>
            <h2 id="requests" className="p-4 pb-0 text-base font-semibold">Your requests</h2>
            {data.requests.length === 0 ? (
              <EmptyState icon={<CalendarDaysIcon />} title="No requests yet" description="Leave you ask for will show here." />
            ) : (
              <ul className="divide-y">
                {data.requests.map((r) => (
                  <li key={r.id} aria-label={dateRange(r)} className="flex flex-wrap items-start gap-x-3 gap-y-2 p-4">
                    <div className="grid min-w-0 flex-1 basis-56 gap-1"><LeaveFacts item={r} /></div>
                    <StatusBadge status={r.status} />
                    {r.status === 'pending' && (
                      <Button variant="outline" size="sm" className="bg-card pointer-coarse:h-11" disabled={cancel.isPending} onClick={() => setCancelling(r)}><XIcon /> Cancel request</Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
      <AlertDialog
        open={!!cancelling}
        onOpenChange={(open) => !open && setCancelling(null)}
        title="Cancel this request?"
        description={cancelling ? `${cancelling.policy.name}, ${dateRange(cancelling)}` : undefined}
        confirmLabel="Cancel request"
        cancelLabel="Keep it"
        destructive
        onConfirm={() => cancelling && cancel.mutate(cancelling.id, { onSuccess: () => toast.success('Request cancelled'), onError: showError })}
      />
    </div>
  )
}
