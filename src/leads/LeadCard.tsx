import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import type { Lead, LeadColumn } from '@/api/leads'
import { MoveMenu } from '@/components/MoveMenu'
import { formatDate, formatMoney } from '@/lib/format'

/** The inside of a lead's card on the board. A lead that became a project cannot move. */
export function LeadCard({ lead, columns, onMove, refocus, onRefocused }: {
  lead: Lead; columns: LeadColumn[]; onMove: (status: string) => void; refocus: boolean; onRefocused: () => void
}) {
  const menu = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!refocus) return
    menu.current?.focus()
    onRefocused()
  }, [refocus, onRefocused])
  const money = lead.status === 'won' ? lead.won_amount : lead.status === 'quote_sent' ? lead.quoted_amount : null
  return (
    <>
      <div className="flex items-start gap-2">
        <Link to={`/leads/${lead.id}`} className="min-w-0 flex-1 text-sm font-medium [overflow-wrap:anywhere] hover:underline pointer-coarse:inline-block pointer-coarse:py-2">{lead.full_name}</Link>
        {!lead.product && <MoveMenu ref={menu} name={lead.full_name} current={lead.status} statuses={columns} onMove={onMove} />}
      </div>
      {lead.company_name && <p className="text-xs [overflow-wrap:anywhere]">{lead.company_name}</p>}
      {money && <p className="text-sm font-semibold tabular-nums">{formatMoney(money)}</p>}
      {lead.product && <p className="text-xs text-success [overflow-wrap:anywhere]">Project: {lead.product.name}</p>}
      <p className="text-xs text-muted-foreground">Added {formatDate(lead.created_at)}</p>
    </>
  )
}
