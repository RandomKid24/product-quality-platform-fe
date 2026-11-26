import type { ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { isStatus } from '@/api/client'
import { labelOf, peopleNames, useComments, useMeta, useTicket, type TicketDetail as Detail } from '@/api/tickets'
import { glass } from '@/components/ui/floating-shell'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { DescriptionList } from '@/components/ui/description-list'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { ChevronLeftIcon, TicketIcon } from '@/components/ui/icons'
import { Skeleton, SkeletonText } from '@/components/ui/skeleton'
import { Timeline } from '@/components/ui/timeline'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { CommentForm } from '@/tickets/CommentForm'
import { PlainText } from '@/tickets/PlainText'
import { Assignees, Deadline, TicketToolbar } from '@/tickets/TicketActions'

const SOURCES: Record<Detail['source'], string> = { manual: 'Manual', auto: 'Automatic', customer_portal: 'Customer portal' }

// Each part of the page sits on its own panel; the ones inside the side panel do not need another.
const PANEL = cn(glass, 'p-4 nav:p-5')

function Section({ id, title, className, children }: { id: string; title: string; className?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={cn('grid content-start gap-3', className)}>
      <h2 id={id} className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  )
}

const Quiet = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>

function Comments({ id, product }: { id: number; product: number | null }) {
  const comments = useComments(id)
  const all = comments.data?.pages.flatMap((page) => page.results)
  const count = comments.data?.pages[0]?.count
  return (
    <Section id="comments" title={count ? `Comments (${count})` : 'Comments'} className={PANEL}>
      {!all ? (
        comments.isError ? null : <div role="status" aria-label="Loading comments"><SkeletonText /></div>
      ) : all.length === 0 ? (
        <Quiet>No comments yet.</Quiet>
      ) : (
        <ol className="divide-y rounded-lg border bg-card/60">
          {all.map((comment) => {
            const author = comment.author?.name ?? 'Former member'
            return (
              <li key={comment.id} className="flex gap-3 p-4">
                <Avatar name={author} />
                <div className="grid min-w-0 flex-1 gap-1">
                  <p className="flex flex-wrap items-baseline gap-x-3 text-sm">
                    <span className="font-semibold">{author}</span>
                    <time dateTime={comment.created_at} className="text-xs text-muted-foreground">{formatDateTime(comment.created_at)}</time>
                  </p>
                  <PlainText text={comment.body} mentions={comment.mentions} />
                </div>
              </li>
            )
          })}
        </ol>
      )}
      {comments.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
          {comments.error.message}
          <Button variant="outline" size="sm" onClick={() => void (all ? comments.fetchNextPage() : comments.refetch())}>Try again</Button>
        </div>
      )}
      {comments.hasNextPage && !comments.isError && (
        <Button variant="outline" className="justify-self-start" loading={comments.isFetchingNextPage} onClick={() => void comments.fetchNextPage()}>
          Show more comments
        </Button>
      )}
      <CommentForm ticketId={id} product={product} moreToLoad={!!comments.hasNextPage} />
    </Section>
  )
}

function Ticket({ id, back }: { id: number; back: string }) {
  const ticket = useTicket(id)
  const meta = useMeta().data

  if (isStatus(ticket.error, 404)) return <Missing />
  const data = ticket.data
  if (!data)
    return ticket.isError ? (
      <ErrorState title="Could not load this ticket" description={ticket.error.message}>
        <Button onClick={() => void ticket.refetch()}>Try again</Button>
      </ErrorState>
    ) : (
      <div role="status" aria-label="Loading ticket" className="grid max-w-3xl gap-4">
        <Skeleton className="h-8 w-2/3" />
        <SkeletonText lines={6} />
      </div>
    )

  const assignees = peopleNames(data.assignees)
  const watchers = `${data.watcher_count} ${data.watcher_count === 1 ? 'watcher' : 'watchers'}${data.following ? ', including you' : ''}`
  const details = [
    { label: 'Product', value: data.product?.name ?? 'No product' },
    { label: 'Type', value: labelOf(meta?.ticket_types, data.type) },
    { label: 'Created by', value: data.created_by?.name ?? 'Unknown' },
    { label: 'Created', value: formatDateTime(data.created_at) },
    { label: 'Updated', value: formatDateTime(data.updated_at) },
    { label: 'Source', value: SOURCES[data.source] ?? data.source },
    ...(data.milestone ? [{ label: 'Milestone', value: data.milestone.name }] : []),
    // There is no errors screen yet, so this is not a link.
    ...(data.linked_error_group ? [{ label: 'Linked error', value: `Error group #${data.linked_error_group.id}` }] : []),
    { label: 'Watchers', value: watchers },
  ]

  return (
    <>
      <header className="mb-6 grid gap-2">
        <p className="font-mono text-xs text-muted-foreground">{data.key}</p>
        <h1 className="text-2xl font-semibold tracking-tight break-words">{data.title}</h1>
        <TicketToolbar ticket={data} meta={meta} back={back} />
      </header>
      {/* On narrow screens the controls come right after the description, not below a long history. */}
      <div className="grid items-start gap-3 min-[1100px]:grid-cols-[minmax(0,1fr)_18rem] min-[1100px]:grid-rows-[auto_1fr]">
        <div className="min-w-0">
          <Section id="description" title="Description" className={PANEL}>
            {data.description ? <PlainText text={data.description} links /> : <Quiet>No description.</Quiet>}
          </Section>
        </div>
        <div className="grid min-w-0 gap-3 max-[1099px]:order-last">
          <Comments id={id} product={data.product?.id ?? null} />
          <Section id="activity" title="Activity" className={PANEL}>
            {data.activity.length === 0 ? (
              <Quiet>No activity yet.</Quiet>
            ) : (
              <Timeline
                items={data.activity.map((event) => ({
                  title: event.title,
                  description: [event.description, [event.actor?.name, formatDateTime(event.created_at)].filter(Boolean).join(', ')].filter(Boolean).join('\n'),
                }))}
                className="[&_p]:break-words [&_p]:whitespace-pre-wrap"
              />
            )}
            {data.activity.length >= 100 && <Quiet>Only the first 100 events are shown.</Quiet>}
          </Section>
        </div>
        <aside className={cn(PANEL, 'grid gap-6 min-[1100px]:col-start-2 min-[1100px]:row-span-2 min-[1100px]:row-start-1')}>
          <Section id="assignees" title="Assignees">
            <p className="text-sm break-words">{assignees || (data.former_assignees ? `Unassigned (was ${data.former_assignees})` : 'Unassigned')}</p>
            <Assignees ticket={data} />
          </Section>
          <Section id="deadline" title="Deadline">
            <p className="text-sm">{data.deadline ? formatDateTime(data.deadline) : 'None'}</p>
            <Deadline ticket={data} />
          </Section>
          <Section id="details" title="Details">
            <DescriptionList items={details} columns={1} className="sm:max-[1099px]:grid-cols-2" />
          </Section>
        </aside>
      </div>
    </>
  )
}

export function Missing() {
  return (
    <EmptyState
      icon={<TicketIcon />}
      title="Ticket not found"
      description="It does not exist, or you do not have access to it."
    />
  )
}

export function TicketDetail() {
  const { id = '' } = useParams()
  // The list or board the person came from, with its filters.
  const back = (useLocation().state as { back?: string } | null)?.back ?? '/tickets'
  return (
    <div className="mx-auto max-w-6xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2">
        <Link to={back}><ChevronLeftIcon /> Back to tickets</Link>
      </Button>
      {/^\d{1,15}$/.test(id) ? <Ticket key={id} id={Number(id)} back={back} /> : <Missing />}
    </div>
  )
}
