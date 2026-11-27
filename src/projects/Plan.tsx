import { useState } from 'react'
import { useProductChange } from '@/api/products'
import { savePlan, usePlan, type Plan, type PlanEdit } from '@/api/projects'
import { CheckRow } from '@/components/CheckRow'
import { TextArea } from '@/components/TextArea'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { CheckIcon, EditIcon, ListChecksIcon, XIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { formatDate } from '@/lib/format'
import { Loaded, Panel } from '@/profile/Panel'
import { planChanges, planDraft, type Draft } from './planDraft'

type Names = { value: string; label: string }[]
const NOBODY = 'none'
const PRESETS: Record<string, string> = { full: 'Every phase', frontend: 'Front end only', backend: 'Back end only', maintenance: 'Maintenance' }

function View({ plan, phases }: { plan: Plan; phases: Names }) {
  const name = (key: string) => phases.find((p) => p.value === key)?.label ?? key
  const day = (value: string | null) => (value ? formatDate(value) : 'not set')
  return (
    <div className="grid gap-3 text-sm">
      <p>Starts {day(plan.start_date)}. Ends {day(plan.end_date)}.</p>
      <p className="[overflow-wrap:anywhere]">Lead: {plan.lead?.name ?? 'nobody yet'}. Pod: {plan.pod.length ? plan.pod.map((p) => p.name).join(', ') : 'nobody yet'}.</p>
      <p className="[overflow-wrap:anywhere]">Phases: {plan.phases.map(name).join(', ')}.</p>
      <p className="[overflow-wrap:anywhere]">Tech stack: {plan.tech_stack.length ? plan.tech_stack.join(', ') : 'not set'}.</p>
      {plan.schedule.length > 0 && (
        <ul aria-label="Schedule" className="divide-y border-y">
          {plan.schedule.map((row) => (
            <li key={row.phase} className="flex flex-wrap gap-x-3 py-1.5">
              <span className="min-w-24 font-medium">{name(row.phase)}</span>
              <span className="text-muted-foreground">{day(row.start)} to {day(row.end)}{row.hours !== null && `, ${row.hours} hours planned`}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-1">
        <h3 className="font-semibold">Requirements (SRS)</h3>
        {plan.srs ? <p className="max-h-80 overflow-y-auto whitespace-pre-wrap [overflow-wrap:anywhere]" tabIndex={0}>{plan.srs}</p> : <p className="text-muted-foreground">Not written yet.</p>}
        {plan.srs_updated_at && <p className="text-xs text-muted-foreground">Updated {formatDate(plan.srs_updated_at)}</p>}
      </div>
    </div>
  )
}

function Edit({ id, plan, phases, onClose }: { id: number; plan: Plan; phases: Names; onClose: () => void }) {
  // What the form started from. A background reload must not turn untouched fields into changes.
  const [start] = useState(() => planDraft(plan))
  const [draft, setDraft] = useState(start)
  const save = useProductChange((body: PlanEdit) => savePlan(id, body))
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }))
  const row = (phase: string) => draft.schedule[phase] ?? { start: '', end: '', hours: '' }
  const setRow = (phase: string, key: 'start' | 'end' | 'hours', value: string) => set('schedule', { ...draft.schedule, [phase]: { ...row(phase), [key]: value } })
  const chosen = phases.filter((p) => draft.phases.includes(p.value))
  const lead = draft.lead === NOBODY ? null : Number(draft.lead)
  const submit = () => {
    const body = planChanges(start, draft)
    if (Object.keys(body).length === 0) return onClose()
    save.mutate(body, { onSuccess: () => { toast.success('Plan saved.'); onClose() } })
  }
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (!save.isPending) submit() }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Start date"><Input type="date" value={draft.start_date} onChange={(e) => set('start_date', e.target.value)} className="bg-card" /></Field>
        <Field label="End date"><Input type="date" value={draft.end_date} onChange={(e) => set('end_date', e.target.value)} className="bg-card" /></Field>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Phases it uses</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(plan.presets).map(([key, list]) => (
            <Button key={key} type="button" size="sm" variant="outline" className="bg-card pointer-coarse:h-11" onClick={() => set('phases', list)}><ListChecksIcon /> {PRESETS[key] ?? key}</Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {phases.map((p) => (
            <CheckRow key={p.value} label={p.label} checked={draft.phases.includes(p.value)}
              onChange={(on) => set('phases', phases.map((x) => x.value).filter((key) => (key === p.value ? on : draft.phases.includes(key))))} />
          ))}
        </div>
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Schedule</legend>
        {chosen.map((p) => (
          <div key={p.value} role="group" aria-label={p.label} className="grid grid-cols-2 items-end gap-2 border-b pb-2 sm:grid-cols-[6rem_1fr_1fr_6rem]">
            <p className="col-span-2 self-center text-sm font-medium sm:col-span-1">{p.label}</p>
            <Input type="date" aria-label={`${p.label} start`} value={row(p.value).start} onChange={(e) => setRow(p.value, 'start', e.target.value)} className="bg-card" />
            <Input type="date" aria-label={`${p.label} end`} value={row(p.value).end} onChange={(e) => setRow(p.value, 'end', e.target.value)} className="bg-card" />
            <Input inputMode="decimal" aria-label={`${p.label} hours`} placeholder="Hours" value={row(p.value).hours} onChange={(e) => setRow(p.value, 'hours', e.target.value)} className="bg-card" />
          </div>
        ))}
      </fieldset>
      <Field label="Lead">
        <Select value={draft.lead} onValueChange={(v) => set('lead', v)}>
          <SelectTrigger aria-label="Lead" className="bg-card pointer-coarse:h-11"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={NOBODY}>Nobody</SelectItem>
            {plan.members.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <fieldset className="grid gap-1">
        <legend className="mb-1 text-sm font-medium">Others on the Pod</legend>
        <p className="text-xs text-muted-foreground">People you add can open the product.</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {plan.members.filter((m) => m.id !== lead).map((m) => (
            <CheckRow key={m.id} label={m.name} checked={draft.pod.includes(m.id)}
              onChange={(on) => set('pod', on ? [...draft.pod, m.id] : draft.pod.filter((x) => x !== m.id))} />
          ))}
        </div>
      </fieldset>
      <Field label="Tech stack" hint="Separate with commas."><Input value={draft.tech} onChange={(e) => set('tech', e.target.value)} className="bg-card" autoComplete="off" /></Field>
      <Field label="Requirements (SRS)"><TextArea rows={10} maxLength={100000} value={draft.srs} onChange={(e) => set('srs', e.target.value)} /></Field>
      {save.error && <Alert variant="danger">{save.error.message}</Alert>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" className="pointer-coarse:h-11" onClick={onClose}><XIcon /> Cancel</Button>
        <Button type="submit" className="pointer-coarse:h-11" loading={save.isPending} disabled={save.isPending}>{!save.isPending && <CheckIcon />} Save plan</Button>
      </div>
    </form>
  )
}

export function PlanPanel({ id, phases }: { id: number; phases: Names }) {
  const plan = usePlan(id)
  const [editing, setEditing] = useState(false)
  return (
    <Panel id="plan" title="Plan">
      <Loaded query={plan} what="the plan">
        {(data) => editing && data.can_work ? <Edit id={id} plan={data} phases={phases} onClose={() => setEditing(false)} /> : (
          <>
            <View plan={data} phases={phases} />
            {data.can_work && <Button variant="outline" className="justify-self-start bg-card pointer-coarse:h-11" onClick={() => setEditing(true)}><EditIcon /> Edit plan</Button>}
          </>
        )}
      </Loaded>
    </Panel>
  )
}
