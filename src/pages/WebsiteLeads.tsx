import { useState } from 'react'
import { Link } from 'react-router'
import { useLeadAction, useRotateWebhook, useSubmissions, type Lead } from '@/api/leads'
import { listQuery, useMeta, type Meta } from '@/api/tickets'
import { CopyField } from '@/components/CopyField'
import { ListPager, LoadingRows } from '@/components/list'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { ArrowRightIcon, InboxIcon, RefreshIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/toast'
import { formatDateTime } from '@/lib/format'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { LeadsHeader } from '@/leads/LeadsHeader'
import { StatusBadge } from '@/tickets/badges'
import { showError } from '@/tickets/notices'

function Row({ lead, meta }: { lead: Lead; meta?: Meta }) {
  const promote = useLeadAction('promote')
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
      <div className="min-w-0 flex-1 basis-60">
        <Link to={`/leads/${lead.id}`} className="text-sm font-medium [overflow-wrap:anywhere] hover:underline pointer-coarse:inline-block pointer-coarse:py-2">{lead.full_name}</Link>
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground [overflow-wrap:anywhere]">
          {[lead.company_name, lead.email, lead.need].filter(Boolean).map((text, i) => <span key={i}>{text}</span>)}
          <span>{formatDateTime(lead.created_at)}</span>
        </p>
      </div>
      {lead.is_submission ? (
        <>
          <Badge>Form submission</Badge>
          <Button variant="outline" size="sm" className="bg-card pointer-coarse:h-11" aria-label={`Make ${lead.full_name} a lead`} loading={promote.isPending} disabled={promote.isPending}
            onClick={() => promote.mutate(lead.id, { onError: showError, onSuccess: () => toast.success('It is now on the board.') })}>
            <ArrowRightIcon /> Make it a lead
          </Button>
        </>
      ) : (
        <StatusBadge value={lead.status} options={meta?.lead_statuses} />
      )}
    </li>
  )
}

function Address({ url }: { url: string }) {
  const rotate = useRotateWebhook()
  const [asking, setAsking] = useState(false)
  return (
    <section aria-labelledby="address" className={cn(glass, 'mb-3 grid gap-3 p-4 nav:p-5')}>
      <h2 id="address" className="text-base font-semibold">Connect your website form</h2>
      <p className="text-sm text-muted-foreground">Your form posts to this address. Keep it secret: anyone who has it can send you submissions.</p>
      <CopyField label="Website form address" value={url} />
      <div>
        <Button variant="outline" size="sm" className="bg-card pointer-coarse:h-11" loading={rotate.isPending} disabled={rotate.isPending} onClick={() => setAsking(true)}>
          <RefreshIcon /> Make a new address
        </Button>
      </div>
      <AlertDialog open={asking} onOpenChange={setAsking} destructive title="Make a new address?"
        description="Your website form stops working until you give it the new address. The old one cannot be brought back." confirmLabel="Make a new address"
        onConfirm={() => rotate.mutate(undefined, { onError: showError, onSuccess: () => toast.success('New address made. Put it in your website form.') })} />
    </section>
  )
}

export function WebsiteLeads() {
  const { params, change } = useListFilters([])
  const query = listQuery(params, ['page', 'per_page'])
  const submissions = useSubmissions(query)
  const meta = useMeta().data
  const data = submissions.data
  return (
    <div className="mx-auto max-w-5xl">
      <LeadsHeader />
      {submissions.isError && !data ? (
        <ErrorState title="Could not load submissions" description={submissions.error.message}>
          <Button onClick={() => void submissions.refetch()}>Try again</Button>
        </ErrorState>
      ) : !data ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading submissions" /></div>
      ) : (
        <>
          <Address url={data.webhook_url} />
          {data.results.length === 0 ? (
            <EmptyState icon={<InboxIcon />} title="Nothing has come in yet" description="Website form posts and leads show here, newest first." />
          ) : (
            <>
              <p className="mb-2 text-sm text-muted-foreground">Every lead and form post, newest first: {data.count}.</p>
              <ul className={cn(glass, 'divide-y overflow-hidden')}>
                {data.results.map((lead) => <Row key={lead.id} lead={lead} meta={meta} />)}
              </ul>
              <ListPager params={params} change={change} data={data} noun="Submissions" />
            </>
          )}
        </>
      )}
    </div>
  )
}
