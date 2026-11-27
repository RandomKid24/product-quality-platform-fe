import type { Plan, PlanEdit } from '@/api/projects'

interface Row { start: string; end: string; hours: string }
/** The plan form's values: everything as the boxes hold it. */
export interface Draft {
  start_date: string; end_date: string; phases: string[]
  schedule: Record<string, Row>
  lead: string; pod: number[]; tech: string; srs: string
}

export const planDraft = (plan: Plan): Draft => ({
  start_date: plan.start_date ?? '',
  end_date: plan.end_date ?? '',
  phases: plan.phases,
  schedule: Object.fromEntries(plan.schedule.map((r) => [r.phase, { start: r.start ?? '', end: r.end ?? '', hours: r.hours === null ? '' : String(r.hours) }])),
  lead: plan.lead ? String(plan.lead.id) : 'none',
  pod: plan.pod.map((p) => p.id).filter((id) => id !== plan.lead?.id),
  tech: plan.tech_stack.join(', '),
  srs: plan.srs,
})

/** The schedule as sent: only phases in use, and only rows with something in them. */
const rows = (d: Draft) =>
  d.phases.flatMap((phase) => {
    const r = d.schedule[phase]
    const hours = r?.hours.trim() ?? ''
    return r && (r.start || r.end || hours) ? [{ phase, start: r.start || null, end: r.end || null, hours: hours || null }] : []
  })

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Only what changed. A changed schedule goes whole, because the server replaces it. */
export function planChanges(before: Draft, after: Draft): PlanEdit {
  const out: PlanEdit = {}
  if (after.start_date !== before.start_date) out.start_date = after.start_date || null
  if (after.end_date !== before.end_date) out.end_date = after.end_date || null
  if (!same([...after.phases].sort(), [...before.phases].sort())) out.phases = after.phases
  const sorted = (d: Draft) => rows(d).sort((a, b) => a.phase.localeCompare(b.phase))
  if (!same(sorted(after), sorted(before))) out.schedule = rows(after)
  const pod = (d: Draft) => d.pod.filter((id) => String(id) !== d.lead).sort((a, b) => a - b)
  if (after.lead !== before.lead || !same(pod(after), pod(before))) {
    out.lead_id = after.lead === 'none' ? null : Number(after.lead)
    out.pod_ids = pod(after)
  }
  const tech = (d: Draft) => d.tech.split(',').map((t) => t.trim()).filter(Boolean)
  if (!same(tech(after), tech(before))) out.tech_stack = tech(after)
  if (after.srs !== before.srs) out.srs = after.srs
  return out
}
