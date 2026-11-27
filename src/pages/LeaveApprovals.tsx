import { useState } from 'react'
import { useApprove, useLeaveQueue, type QueueItem } from '@/api/leave'
import { listQuery, useMeta } from '@/api/tickets'
import { ListPager, LoadingRows } from '@/components/list'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CheckIcon, ClipboardCheckIcon, EditIcon, XIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/toast'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { ApproveDialog, RejectDialog } from '@/leave/Decide'
import { LeaveFacts, LeaveHeader, StatusBadge } from '@/leave/parts'
import { dateRange, days } from '@/leave/words'
import { showError } from '@/tickets/notices'

const ACTION = 'bg-card pointer-coarse:h-11'

export function LeaveApprovals() {
  const { params, change } = useListFilters([])
  const queue = useLeaveQueue(listQuery(params, ['status', 'page', 'per_page']))
  const statuses = useMeta().data?.leave_statuses ?? []
  const approve = useApprove()
  const [quick, setQuick] = useState<QueueItem | null>(null)
  const [editing, setEditing] = useState<QueueItem | null>(null)
  const [rejecting, setRejecting] = useState<QueueItem | null>(null)
  const data = queue.data
  const status = params.get('status') ?? 'pending'

  return (
    <div className="mx-auto max-w-4xl">
      <LeaveHeader />
      <div role="group" aria-label="Status" className="mb-3 flex flex-wrap gap-2">
        {statuses.map((s) => (
          <Button key={s.value} size="sm" variant={s.value === status ? 'primary' : 'outline'} aria-pressed={s.value === status}
            className={cn('pointer-coarse:h-11', s.value !== status && 'bg-card')} onClick={() => change({ status: s.value === 'pending' ? '' : s.value })}>
            {s.label}{data && ` (${data.counts[s.value] ?? 0})`}
          </Button>
        ))}
      </div>
      {queue.isError ? (
        <ErrorState title="Could not load the requests" description={queue.error.message}><Button onClick={() => void queue.refetch()}>Try again</Button></ErrorState>
      ) : !data || (queue.isPlaceholderData && data.results.length === 0) ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading requests" /></div>
      ) : data.results.length === 0 ? (
        <EmptyState icon={<ClipboardCheckIcon />} title={status === 'pending' ? 'Nothing waiting for you' : 'No requests here'} description="Requests from your team will show here." />
      ) : (
        <>
          <ul aria-busy={queue.isPlaceholderData} className={cn(glass, 'divide-y overflow-hidden', queue.isPlaceholderData && 'opacity-60')}>
            {data.results.map((r) => (
              <li key={r.id} aria-label={`${r.user.name}, ${dateRange(r)}`} className="grid gap-2 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">{r.user.name}</p>
                  <StatusBadge status={r.status} />
                </div>
                <LeaveFacts item={r} />
                {r.auto && (
                  <p className="text-sm text-muted-foreground">If approved now: {r.auto.paid} paid, {r.auto.unpaid} unpaid. {r.auto.reasons.join(' ')}</p>
                )}
                {r.clash_text && <p className="text-sm text-muted-foreground">{r.clash_text}</p>}
                {r.status === 'pending' && (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" className="pointer-coarse:h-11" disabled={approve.isPending} onClick={() => setQuick(r)}><CheckIcon /> Approve</Button>
                    <Button size="sm" variant="outline" className={ACTION} onClick={() => setEditing(r)}><EditIcon /> Change and approve</Button>
                    <Button size="sm" variant="outline" className={ACTION} onClick={() => setRejecting(r)}><XIcon /> Reject</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <ListPager params={params} change={change} data={data} noun="Requests" />
        </>
      )}
      <AlertDialog
        open={!!quick}
        onOpenChange={(open) => !open && setQuick(null)}
        title="Approve as asked?"
        description={quick ? `${quick.user.name}: ${days(quick.days)}, ${dateRange(quick)}` : undefined}
        confirmLabel="Approve"
        onConfirm={() => quick && approve.mutate({ id: quick.id, body: {} }, { onSuccess: () => toast.success('Leave approved'), onError: showError })}
      />
      {editing && <ApproveDialog item={editing} onClose={() => setEditing(null)} />}
      {rejecting && <RejectDialog item={rejecting} onClose={() => setRejecting(null)} />}
    </div>
  )
}
