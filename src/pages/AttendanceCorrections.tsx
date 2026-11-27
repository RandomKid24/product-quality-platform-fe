import { useState } from 'react'
import { useCancelCorrection, useCorrections, type Correction } from '@/api/attendance'
import { AttendanceHeader, CorrectionFacts } from '@/attendance/parts'
import { AskDialog, DecideDialog } from '@/attendance/CorrectionDialogs'
import { LoadingRows } from '@/components/list'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CalendarCheckIcon, CheckIcon, PlusIcon, XIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/toast'
import { todayInIndia } from '@/lib/format'
import { cn } from '@/lib/utils'
import { showError } from '@/tickets/notices'

type Deciding = { item: Correction; verdict: 'approve' | 'reject' }

function Section({ title, items, empty, who, actions }: { title: string; items: Correction[]; empty: string; who?: boolean; actions?: (item: Correction) => React.ReactNode }) {
  return (
    <section aria-label={title} className="grid gap-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className={cn(glass, 'overflow-hidden')}>
        {items.length === 0 ? <EmptyState icon={<CalendarCheckIcon />} title={empty} /> : (
          <ul className="divide-y">
            {items.map((item) => (
              <li key={item.id} className="grid gap-2 p-4">
                <div className="grid gap-1"><CorrectionFacts item={item} who={who} /></div>
                {actions?.(item)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export function AttendanceCorrections() {
  const list = useCorrections()
  const cancel = useCancelCorrection()
  const [asking, setAsking] = useState(false)
  const [deciding, setDeciding] = useState<Deciding | null>(null)
  const data = list.data
  return (
    <div className="mx-auto max-w-3xl">
      <AttendanceHeader />
      {!data ? (
        list.isError
          ? <ErrorState title="Could not load corrections" description={list.error.message}><Button onClick={() => void list.refetch()}>Try again</Button></ErrorState>
          : <LoadingRows label="Loading corrections" />
      ) : (
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">Corrections go back {data.max_age_days} days.</p>
            <Button className="pointer-coarse:h-11" onClick={() => setAsking(true)}><PlusIcon /> Ask for a correction</Button>
          </div>
          {data.can_review && (
            <Section title="Waiting for a decision" items={data.pending} who empty="Nothing is waiting" actions={(item) => item.can_decide ? (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" className="pointer-coarse:h-11" onClick={() => setDeciding({ item, verdict: 'approve' })}><CheckIcon /> Approve</Button>
                <Button size="sm" variant="outline" className="pointer-coarse:h-11" onClick={() => setDeciding({ item, verdict: 'reject' })}><XIcon /> Reject</Button>
              </div>
            ) : <p className="text-xs text-muted-foreground">Another owner or admin has to decide this.</p>} />
          )}
          <Section title="Your requests" items={data.mine} empty="You have not asked for a correction" actions={(item) => item.can_cancel && (
            <div>
              <Button size="sm" variant="outline" className="pointer-coarse:h-11" disabled={cancel.isPending}
                onClick={() => cancel.mutate(item.id, { onSuccess: () => toast.success('Request cancelled'), onError: showError })}><XIcon /> Cancel request</Button>
            </div>
          )} />
          {data.can_review && <Section title="Recently decided" items={data.decided} who empty="Nothing has been decided yet" />}
        </div>
      )}
      {asking && <AskDialog date={todayInIndia()} onClose={() => setAsking(false)} />}
      {deciding && <DecideDialog {...deciding} onClose={() => setDeciding(null)} />}
    </div>
  )
}
