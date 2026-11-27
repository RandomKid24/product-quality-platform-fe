import { expect, test } from 'vitest'
import { plan } from '@/test/batch10'
import { planChanges, planDraft } from './planDraft'

const start = planDraft(plan)

test('an untouched plan sends nothing, and the lead is not also in the Pod list', () => {
  expect(start.pod).toEqual([2])
  expect(planChanges(start, planDraft(plan))).toEqual({})
})

test('sends only what changed; a changed schedule goes whole, with blanks as null', () => {
  expect(planChanges(start, { ...start, start_date: '', srs: 'New' })).toEqual({ start_date: null, srs: 'New' })
  const schedule = { ...start.schedule, live: { start: '', end: '2026-12-01', hours: ' ' } }
  expect(planChanges(start, { ...start, schedule })).toEqual({ schedule: [
    { phase: 'fe', start: '2026-11-02', end: null, hours: '12.5' }, { phase: 'live', start: null, end: '2026-12-01', hours: null },
  ] })
})

test('a new lead sends the whole team', () => {
  expect(planChanges(start, { ...start, lead: '2' })).toEqual({ lead_id: 2, pod_ids: [] })
  expect(planChanges(start, { ...start, lead: 'none' })).toEqual({ lead_id: null, pod_ids: [2] })
})
