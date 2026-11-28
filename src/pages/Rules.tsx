import { PageHeader } from '@/components/ui/app-shell'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { RULE_FILTER_KEYS, RULE_PARAMS, useDeleteRule, useRules, useToggleRule, type Rule, type RuleLog } from '@/api/rules'
import { labelOf, listQuery, useMeta, type Meta, type Option } from '@/api/tickets'
import { FilterBar } from '@/components/FilterBar'
import { ListPager, LoadingRows } from '@/components/list'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { EditIcon, PlusIcon, TrashIcon, WorkflowIcon } from '@/components/ui/icons'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/components/ui/toast'
import { formatDateTime } from '@/lib/format'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { NOT_RUN, ruleSentence, times } from '@/rules/words'
import { showError } from '@/tickets/notices'

// The server's keys: "fired" is most fired first.
const SORTS: Option[] = [
  { value: '-created', label: 'Newest first' },
  { value: 'created', label: 'Oldest first' },
  { value: 'name', label: 'Name, A to Z' },
  { value: '-name', label: 'Name, Z to A' },
  { value: 'fired', label: 'Fired most' },
  { value: '-fired', label: 'Fired least' },
]
const ACTIVE: Option[] = [{ value: '1', label: 'On' }, { value: '0', label: 'Off' }]

function Row({ rule, meta, back, onDelete }: { rule: Rule; meta?: Meta; back: string; onDelete: () => void }) {
  const toggle = useToggleRule(rule.id)
  const on = toggle.isPending ? toggle.variables : rule.is_active
  return (
    <li className="grid gap-2 p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold [overflow-wrap:anywhere]">{rule.name}</h2>
          <p className="mt-1 text-sm">{ruleSentence(rule, meta)}</p>
        </div>
        <label className="flex shrink-0 items-center gap-2 text-sm pointer-coarse:min-h-11">
          <span aria-hidden className="w-6 text-right text-muted-foreground">{on ? 'On' : 'Off'}</span>
          <Switch aria-label={`${rule.name} is on`} checked={on} disabled={toggle.isPending}
            onCheckedChange={(next) => toggle.mutate(next, { onError: showError })} />
        </label>
      </div>
      {rule.trigger_type !== 'error_threshold' && <p className="text-sm text-warning">{NOT_RUN}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <p className="flex min-w-0 flex-wrap gap-x-3 text-xs text-muted-foreground">
          <span>{rule.product?.name ?? 'All products'}</span>
          <span>{rule.assign_to ? `Assigns to ${rule.assign_to.name}` : 'No assignee'}</span>
          <span>{rule.last_triggered_at ? `Fired ${times(rule.trigger_count)}, last on ${formatDateTime(rule.last_triggered_at)}` : 'Never fired'}</span>
        </p>
        <div className="ml-auto flex gap-1">
          <Button asChild variant="ghost" size="sm" className="pointer-coarse:h-11">
            <Link to={`/automation/${rule.id}/edit`} state={{ back }} aria-label={`Edit ${rule.name}`}><EditIcon /> Edit</Link>
          </Button>
          <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive pointer-coarse:h-11"
            aria-label={`Delete ${rule.name}`} onClick={onDelete}><TrashIcon /> Delete</Button>
        </div>
      </div>
    </li>
  )
}

function Activity({ logs, meta }: { logs: RuleLog[]; meta?: Meta }) {
  return (
    <section aria-labelledby="activity" className={cn(glass, 'mt-3 grid gap-3 p-4 nav:p-5')}>
      <h2 id="activity" className="text-base font-semibold">Recent activity</h2>
      {logs.length === 0 ? (
        <p className="text-sm text-muted-foreground">No rule has fired yet.</p>
      ) : (
        <ul className="divide-y rounded-lg border bg-card">
          {logs.map((log) => (
            <li key={log.id} className="grid gap-1 p-3 text-sm">
              <p className="[overflow-wrap:anywhere]"><span className="font-medium">{log.rule.name}</span>: {labelOf(meta?.rule_actions, log.action_taken).toLowerCase()}, matched {times(log.matched_count)}</p>
              {log.ticket && (
                <Link to={`/tickets/${log.ticket.id}`} className="justify-self-start text-primary [overflow-wrap:anywhere] hover:underline pointer-coarse:py-2">{log.ticket.key} {log.ticket.title}</Link>
              )}
              <p className="text-xs text-muted-foreground">{formatDateTime(log.created_at)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export const Rules = () => <RuleList />

/** All rules, or one product's on its tab. The activity list is for all products, so the tab leaves it out. */
export function RuleList({ product }: { product?: number }) {
  const { params, change, clear } = useListFilters(RULE_FILTER_KEYS)
  const shown = listQuery(params, RULE_PARAMS)
  const query = product === undefined ? shown : `?product=${product}${shown && `&${shown.slice(1)}`}`
  const rules = useRules(query)
  const meta = useMeta().data
  const remove = useDeleteRule()
  const [asking, setAsking] = useState<Rule | null>(null)
  const heading = useRef<HTMLHeadingElement & HTMLDivElement>(null)
  const filtered = RULE_FILTER_KEYS.some((key) => params.get(key))
  const data = rules.data
  const add = <Button asChild><Link to="/automation/new"><PlusIcon /> New rule</Link></Button>

  const confirm = () => {
    if (!asking) return
    remove.mutate(asking.id, {
      onError: showError,
      onSuccess: () => {
        toast.success('Rule deleted.')
        // The button that opened the dialog is gone with its row.
        setTimeout(() => heading.current?.focus())
      },
    })
  }

  return (
    <div>
      {product === undefined ? (
        <div ref={heading} tabIndex={-1} className="outline-none">
            <PageHeader title="Automation rules" className="mb-2" description={data && `${data.count} ${data.count === 1 ? 'rule' : 'rules'}`} actions={add} />
          </div>
      ) : (
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 className="mr-auto text-lg font-semibold outline-none" ref={heading} tabIndex={-1}>Automation rules</h2>
          {add}
        </div>
      )}
      <p className="mb-4 text-sm text-muted-foreground">Rules are checked on a schedule by the server, not at the moment you save them.</p>
      <FilterBar
        params={params}
        change={change}
        clear={clear}
        search={{ label: 'Search rules', placeholder: 'Search name' }}
        picks={[
          { key: 'trigger', label: 'Trigger', all: 'All triggers', options: meta?.rule_triggers ?? [] },
          { key: 'active', label: 'On or off', all: 'On and off', options: ACTIVE },
        ]}
        sorts={SORTS}
        defaultSort="-created"
      />
      {rules.isError ? (
        <ErrorState title="Could not load rules" description={rules.error.message}>
          <Button onClick={() => void rules.refetch()}>Try again</Button>
        </ErrorState>
      ) : !data || (rules.isPlaceholderData && data.results.length === 0) ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading rules" /></div>
      ) : (
        <>
          {data.results.length === 0 ? (
            <EmptyState
              icon={<WorkflowIcon />}
              title={filtered ? 'No rules match' : 'No rules yet'}
              description={filtered ? 'Try a different search or remove a filter.' : 'A rule can make a ticket when an error keeps happening.'}
              action={filtered ? <Button variant="outline" onClick={clear}>Clear filters</Button> : add}
            />
          ) : (
            <>
              <ul aria-busy={rules.isPlaceholderData} className={cn(glass, 'divide-y overflow-hidden transition-opacity', rules.isPlaceholderData && 'opacity-60')}>
                {data.results.map((rule) => <Row key={rule.id} rule={rule} meta={meta} back={product === undefined ? `/automation${query}` : `/products/${product}/automation${shown}`} onDelete={() => setAsking(rule)} />)}
              </ul>
              <ListPager params={params} change={change} data={data} noun="Rules" />
            </>
          )}
          {product === undefined && <Activity logs={data.recent_logs} meta={meta} />}
        </>
      )}
      <AlertDialog open={!!asking} onOpenChange={(open) => !open && setAsking(null)} destructive title="Delete this rule?"
        description={`"${asking?.name ?? ''}" will stop and be deleted. Tickets it already made are kept.`} confirmLabel="Delete" onConfirm={confirm} />
    </div>
  )
}
