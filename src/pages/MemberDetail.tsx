import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { isStatus } from '@/api/client'
import { useForgetMember, useMember, useRemoveMember, type MemberPage } from '@/api/team'
import { useMeta } from '@/api/tickets'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { ChevronLeftIcon, EditIcon, TrashIcon, UsersIcon } from '@/components/ui/icons'
import { SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { MemberTags } from '@/team/RoleBadge'
import { Priority, StatusBadge } from '@/tickets/badges'
import { showError } from '@/tickets/notices'

const PANEL = cn(glass, 'min-w-0 p-4 nav:p-5')

export const MissingMember = () => <EmptyState icon={<UsersIcon />} title="Person not found" description="They are not in this company, or they were removed." />

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

function Page({ data }: { data: MemberPage }) {
  const { member } = data
  const meta = useMeta().data
  const navigate = useNavigate()
  const remove = useRemoveMember()
  const forget = useForgetMember()
  const [asking, setAsking] = useState(false)
  return (
    <div className="grid gap-3">
      <header className={cn(PANEL, 'grid gap-4')}>
        <div className="flex flex-wrap items-center gap-3">
          <span aria-hidden><Avatar name={member.name} size="lg" /></span>
          <div className="min-w-0 flex-1 basis-48">
            <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{member.name}</h1>
            <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">@{member.username}{member.is_you && ' (you)'}</p>
          </div>
          {member.can_edit && (
            <Button asChild variant="outline" size="sm" className="bg-card pointer-coarse:h-11"><Link to={`/team/${member.id}/edit`}><EditIcon /> Edit</Link></Button>
          )}
          {member.can_remove && (
            <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive pointer-coarse:h-11"
              loading={remove.isPending || remove.isSuccess} onClick={() => setAsking(true)}>
              <TrashIcon /> Remove
            </Button>
          )}
        </div>
        <MemberTags member={member} roles={meta?.roles} />
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Fact label="Joined">{formatDate(member.joined_at)}</Fact>
          {member.email && <Fact label="Email">{member.email}</Fact>}
          {member.discord_id && <Fact label="Discord ID">{member.discord_id}</Fact>}
        </dl>
      </header>

      <dl className="grid gap-3 sm:grid-cols-3">
        <Count label="Open tickets" value={data.open_count} />
        <Count label="Resolved in the last 30 days" value={data.resolved_30d} />
        <Count label="On-time streak, in days" value={data.on_time_streak} />
      </dl>
      {data.milestones.length > 0 && (
        <section aria-labelledby="milestones" className={PANEL}>
          <h2 id="milestones" className="mb-2 text-base font-semibold">Milestones</h2>
          <ul className="grid gap-1 text-sm">{data.milestones.map((line, i) => <li key={i} className="[overflow-wrap:anywhere]">{line}</li>)}</ul>
        </section>
      )}

      <section aria-labelledby="their-tickets" className={PANEL}>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="their-tickets" className="text-base font-semibold">Open tickets</h2>
          <Link to={`/tickets?assigned=${member.user_id}`} className="text-sm text-accent-foreground underline pointer-coarse:inline-block pointer-coarse:py-2">All their tickets</Link>
        </div>
        {data.tickets.length === 0 ? (
          <p className="text-sm text-muted-foreground">No open tickets that you can see.</p>
        ) : (
          <ul className="divide-y rounded-lg border bg-card px-3">
            {data.tickets.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
                <span className="font-mono text-xs text-muted-foreground">{t.key}</span>
                <Link to={`/tickets/${t.id}`} className="min-w-0 flex-1 basis-48 font-medium [overflow-wrap:anywhere] hover:underline pointer-coarse:py-2">{t.title}</Link>
                <Priority value={t.priority} options={meta?.ticket_priorities} />
                <StatusBadge value={t.status} options={meta?.ticket_statuses} />
              </li>
            ))}
          </ul>
        )}
        {data.open_count > data.tickets.length && <p className="mt-2 text-xs text-muted-foreground">Showing {data.tickets.length} of {data.open_count} open tickets.</p>}
      </section>

      <AlertDialog open={asking} onOpenChange={setAsking} destructive title={`Remove ${member.name}?`} confirmLabel="Remove"
        description="They lose access, their open tickets are unassigned from them, and they leave payroll from today."
        onConfirm={() => remove.mutate(member.id, {
          onError: showError,
          onSuccess: () => {
            toast.success('Removed from the team.')
            void Promise.resolve(navigate('/team', { replace: true })).then(() => forget(member.id))
          },
        })} />
    </div>
  )
}

function One({ id }: { id: number }) {
  const page = useMember(id)
  if (isStatus(page.error, 404)) return <MissingMember />
  if (page.data) return <Page data={page.data} />
  return page.isError ? (
    <ErrorState title="Could not load this person" description={page.error.message}>
      <Button onClick={() => void page.refetch()}>Try again</Button>
    </ErrorState>
  ) : (
    <div role="status" aria-label="Loading person"><SkeletonText lines={6} /></div>
  )
}

export function MemberDetail() {
  const { id = '' } = useParams()
  return (
    <div className="mx-auto max-w-4xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to="/team"><ChevronLeftIcon /> Back to the team</Link></Button>
      {/^\d{1,15}$/.test(id) ? <One key={id} id={Number(id)} /> : <MissingMember />}
    </div>
  )
}
