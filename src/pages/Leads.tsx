import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useLeadBoard, type Lead, type LeadColumn } from '@/api/leads'
import { LoadingRows } from '@/components/list'
import { MoveMenu } from '@/components/MoveMenu'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { UsersIcon } from '@/components/ui/icons'
import { useDragLift } from '@/components/ui/motion-hooks'
import { formatDate, formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'
import { LeadsHeader } from '@/leads/LeadsHeader'
import { MoveDialog, type PendingMove } from '@/leads/MoveDialog'

const DOTS: Record<string, string> = { generated: 'bg-info', req_gathering: 'bg-info', estimation: 'bg-warning', quote_sent: 'bg-purple', won: 'bg-success' }

type Drag = ReturnType<typeof useDragLift<string>>

function Card({ lead, columns, drag, onMove, refocus, onRefocused }: {
  lead: Lead; columns: LeadColumn[]; drag: Drag; onMove: (status: string) => void; refocus: boolean; onRefocused: () => void
}) {
  const navigate = useNavigate()
  const menu = useRef<HTMLButtonElement>(null)
  const fixed = !!lead.product // a lead that became a project cannot move
  useEffect(() => {
    if (!refocus) return
    menu.current?.focus()
    onRefocused()
  }, [refocus, onRefocused])
  const money = lead.status === 'won' ? lead.won_amount : lead.status === 'quote_sent' ? lead.quoted_amount : null
  return (
    <li
      onPointerDown={fixed ? undefined : drag.start(String(lead.id))}
      onDragStart={(event) => event.preventDefault()}
      onClick={(event) => {
        // The name is the real link; this lets the rest of the card open the lead too.
        const target = event.target as HTMLElement
        if (!event.currentTarget.contains(target) || target.closest('a, button')) return
        void navigate(`/leads/${lead.id}`)
      }}
      className={cn('grid gap-1 rounded-xl border bg-card p-3 select-none [-webkit-touch-callout:none] hover:border-muted-foreground/40',
        fixed ? 'cursor-pointer' : 'cursor-grab', drag.drag?.id === String(lead.id) && 'opacity-50')}
    >
      <div className="flex items-start gap-2">
        <Link to={`/leads/${lead.id}`} className="min-w-0 flex-1 text-sm font-medium [overflow-wrap:anywhere] hover:underline">{lead.full_name}</Link>
        {!fixed && <MoveMenu ref={menu} name={lead.full_name} current={lead.status} statuses={columns} onMove={onMove} />}
      </div>
      {lead.company_name && <p className="text-xs [overflow-wrap:anywhere]">{lead.company_name}</p>}
      {money && <p className="text-sm font-semibold tabular-nums">{formatMoney(money)}</p>}
      {lead.product && <p className="text-xs text-success [overflow-wrap:anywhere]">Project: {lead.product.name}</p>}
      <p className="text-xs text-muted-foreground">Added {formatDate(lead.created_at)}</p>
    </li>
  )
}

export function Leads() {
  const board = useLeadBoard()
  const [pending, setPending] = useState<PendingMove | null>(null)
  const [lastMoved, setLastMoved] = useState<number | null>(null)
  const data = board.data

  const ask = (id: number, status: string) => {
    const lead = data?.leads.find((l) => l.id === id)
    const column = data?.columns.find((c) => c.value === status)
    if (lead && column && lead.status !== status) setPending({ lead, status, label: column.label })
  }
  const scroller = useRef<HTMLDivElement>(null)
  const drag = useDragLift<string>({
    locate: (x, y) => {
      const edge = scroller.current!.getBoundingClientRect()
      if (x > edge.right - 48) scroller.current!.scrollLeft += 14
      else if (x < edge.left + 48) scroller.current!.scrollLeft -= 14
      return document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-column]')?.dataset.column ?? null
    },
    drop: (id, status) => ask(Number(id), status),
  })

  return (
    <>
      <LeadsHeader />
      {board.isError && !data ? (
        <ErrorState title="Could not load leads" description={board.error.message}>
          <Button onClick={() => void board.refetch()}>Try again</Button>
        </ErrorState>
      ) : !data ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading leads" /></div>
      ) : data.leads.length === 0 ? (
        <EmptyState icon={<UsersIcon />} title="No leads yet" description="Add one by hand, or promote a website submission."
          action={<Button asChild variant="outline"><Link to="/leads/website">See website submissions</Link></Button>} />
      ) : (
        <div ref={scroller} data-scrolls className={cn('flex gap-3 overflow-x-auto pb-3', !drag.drag && 'snap-x snap-mandatory')}>
          {data.columns.map((column) => {
            const leads = data.leads.filter((l) => l.status === column.value)
            return (
              <section key={column.value} aria-label={column.label} data-column={column.value}
                className={cn(glass, 'grid w-[85%] max-w-72 shrink-0 snap-start content-start gap-2 p-2 sm:w-64', drag.drag?.slot === column.value && 'border-primary ring-2 ring-primary/30')}>
                <div className="px-1 py-1">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <span aria-hidden className={cn('size-2 rounded-full', DOTS[column.value] ?? 'bg-muted-foreground')} />
                    {column.label}
                    <span className="ml-auto font-normal text-muted-foreground tabular-nums">{column.count}</span>
                  </h2>
                  {column.total !== null && <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">{formatMoney(column.total)}</p>}
                </div>
                {leads.length === 0 ? (
                  <p className="rounded-lg border border-dashed py-4 text-center text-xs text-muted-foreground">No leads</p>
                ) : (
                  <ul className="grid gap-2">
                    {leads.map((lead) => <Card key={lead.id} lead={lead} columns={data.columns} drag={drag} onMove={(status) => ask(lead.id, status)}
                      refocus={lastMoved === lead.id} onRefocused={() => setLastMoved(null)} />)}
                  </ul>
                )}
              </section>
            )
          })}
        </div>
      )}
      <MoveDialog move={pending} onClose={() => setPending(null)} returnFocus={setLastMoved} />
    </>
  )
}
