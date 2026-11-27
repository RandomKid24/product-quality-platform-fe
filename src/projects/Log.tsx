import { useState } from 'react'
import { useProductChange } from '@/api/products'
import { addLog, useLog, WRITE_KINDS, type Lifecycle, type LogEntry } from '@/api/projects'
import { listQuery } from '@/api/tickets'
import { CheckRow } from '@/components/CheckRow'
import { ListPager } from '@/components/list'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PlusIcon } from '@/components/ui/icons'
import { Field } from '@/components/ui/label'
import { MentionInput } from '@/components/ui/mention-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatDateTime } from '@/lib/format'
import { useListFilters } from '@/lib/useListFilters'
import { Loaded, Panel } from '@/profile/Panel'

const ALL = 'all'
const KINDS = [...WRITE_KINDS, { value: 'stage', label: 'Phase moves' }, { value: 'schedule', label: 'Schedule changes' }, { value: 'crunch', label: 'Crunch' }, { value: 'setup', label: 'Setup' }]

function Write({ project }: { project: Lifecycle }) {
  const add = useProductChange((body: { kind: string; body: string }) => addLog(project.id, body))
  const [kind, setKind] = useState('update')
  const [body, setBody] = useState('')
  return (
    <form noValidate className="grid gap-2 border-b pb-3"
      onSubmit={(e) => { e.preventDefault(); if (!add.isPending) add.mutate({ kind, body: body.trim() }, { onSuccess: () => { setBody(''); setKind('update') } }) }}>
      <Field label="Kind">
        <Select value={kind} onValueChange={setKind}>
          <SelectTrigger aria-label="Kind of entry" className="w-44 bg-card pointer-coarse:h-11"><SelectValue /></SelectTrigger>
          <SelectContent>{WRITE_KINDS.map((k) => <SelectItem key={k.value} value={k.value}>{k.label}</SelectItem>)}</SelectContent>
        </Select>
      </Field>
      <MentionInput label="New log entry" placeholder="What happened? @ to mention" value={body} onChange={setBody}
        // The server finds mentions by username, so that is what gets typed.
        people={project.mention_people.map((p) => ({ id: p.username, name: p.username, role: p.name }))} />
      {add.error && <Alert variant="danger">{add.error.message}</Alert>}
      <Button type="submit" className="justify-self-start pointer-coarse:h-11" loading={add.isPending} disabled={add.isPending || !body.trim()}>{!add.isPending && <PlusIcon />} Add to log</Button>
    </form>
  )
}

function Entry({ entry, phases }: { entry: LogEntry; phases: Lifecycle['nodes'] }) {
  const name = (key: string) => phases.find((p) => p.key === key)?.label ?? key
  return (
    <li className="grid gap-1 py-3">
      <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="outline">{entry.kind_label}</Badge>
        <span>{entry.author?.name ?? 'Someone'}, {formatDateTime(entry.created_at)}</span>
        {entry.from_stage && entry.to_stage && <span>{name(entry.from_stage)} to {name(entry.to_stage)}</span>}
      </p>
      {entry.body && <p className="text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{entry.body}</p>}
    </li>
  )
}

export function LogPanel({ project }: { project: Lifecycle }) {
  const { params, change } = useListFilters(['kind', 'mine'])
  const log = useLog(project.id, listQuery(params, ['kind', 'mine', 'page', 'per_page']))
  const filtered = !!(params.get('kind') || params.get('mine'))
  return (
    <Panel id="log" title="Project log" hint="Entries are never edited. To fix one, add a correction.">
      {project.can_work && <Write project={project} />}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={params.get('kind') ?? ALL} onValueChange={(v) => change({ kind: v === ALL ? '' : v })}>
          <SelectTrigger aria-label="Show entries" className="w-48 bg-card pointer-coarse:h-11"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={ALL}>All entries</SelectItem>{KINDS.map((k) => <SelectItem key={k.value} value={k.value}>{k.label}</SelectItem>)}</SelectContent>
        </Select>
        <CheckRow label="Only ones that mention me" checked={params.get('mine') === '1'} onChange={(on) => change({ mine: on ? '1' : '' })} />
      </div>
      <Loaded query={log} what="the log">
        {(data) => data.results.length === 0 ? <p className="text-sm text-muted-foreground">{filtered ? 'No entries match.' : 'Nothing in the log yet.'}</p> : (
          <div>
            <ol aria-label="Log entries" aria-busy={log.isPlaceholderData} className="divide-y">
              {data.results.map((entry) => <Entry key={entry.id} entry={entry} phases={project.nodes} />)}
            </ol>
            {(data.pages > 1 || params.get('per_page')) && <ListPager params={params} change={change} data={data} noun="Entries" />}
          </div>
        )}
      </Loaded>
    </Panel>
  )
}
