import { useCallback, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useLeadBoard, type Lead } from '@/api/leads'
import { LoadingRows } from '@/components/list'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { UsersIcon } from '@/components/ui/icons'
import { OrderlaneKanban } from '@/components/ui/orderlane-kanban'
import { formatMoney } from '@/lib/format'
import { kanbanGroups, type GroupRule } from '@/lib/kanbanGroups'
import { cn } from '@/lib/utils'
import { LeadCard } from '@/leads/LeadCard'
import { LeadsHeader } from '@/leads/LeadsHeader'
import { MoveDialog, type PendingMove } from '@/leads/MoveDialog'

const DOTS: Record<string, string> = { generated: 'bg-info', req_gathering: 'bg-info', estimation: 'bg-info', quote_sent: 'bg-purple', won: 'bg-success', lost: 'bg-destructive' }
const GROUPS: GroupRule[] = [['Pipeline', ['generated', 'req_gathering', 'estimation', 'quote_sent']], ['Closed', ['won', 'lost']]]

export function Leads() {
  const board = useLeadBoard()
  const navigate = useNavigate()
  const [pending, setPending] = useState<PendingMove | null>(null)
  const [lastMoved, setLastMoved] = useState<number | null>(null)
  const forget = useCallback(() => setLastMoved(null), [])
  const data = board.data

  const ask = (lead: Lead, status: string) => {
    const column = data?.columns.find((c) => c.value === status)
    if (column && lead.status !== status) setPending({ lead, status, label: column.label })
  }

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
        <OrderlaneKanban<Lead>
          label="Lead board"
          unit={['lead', 'leads']}
          emptyText="No leads"
          groups={kanbanGroups(data.columns.map((c) => ({ key: c.value, label: c.label, dot: DOTS[c.value], count: c.count, note: c.total !== null ? formatMoney(c.total) : undefined })), GROUPS)}
          value={Object.fromEntries(data.columns.map((c) => [c.value, data.leads.filter((l) => l.status === c.value)]))}
          onMove={ask}
          onCardClick={(lead) => void navigate(`/leads/${lead.id}`)}
          isLocked={(lead) => !!lead.product}
          renderCard={(lead) => (
            <LeadCard lead={lead} columns={data.columns} onMove={(status) => ask(lead, status)} refocus={lastMoved === lead.id} onRefocused={forget} />
          )}
        />
      )}
      <MoveDialog move={pending} onClose={() => setPending(null)} returnFocus={setLastMoved} />
    </>
  )
}
