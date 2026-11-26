import { z } from 'zod'
import type { EstimateInputs } from '@/api/costing'
import { toIndiaInput } from '@/lib/format'

const wholeDays = z.string().refine((t) => /^\d{1,5}$/.test(t.trim()) && Number(t) <= 36500, 'Use a whole number from 0 to 36500.')
const upTo = (max: number) => z.string().max(max, `Use at most ${max} characters.`)

// Only what the server insists on before saving. Other numbers go as typed: the server reads junk as 0.
export const schema = z.object({
  name: upTo(200).refine((t) => t.trim(), 'Give the estimate a project name.'),
  client_name: upTo(200),
  quote_date: z.string(),
  dedicated_days: wholeDays,
  client_days: wholeDays,
  rent_monthly: upTo(20),
  ai_per_person_month: upTo(20),
  margin_percent: upTo(12),
  margin_mode: z.string(),
  pitch_price: upTo(20),
  actual_price: upTo(20),
  people: z.array(z.object({ name: upTo(120), role: upTo(120), salary: upTo(40), time: upTo(40), unit: z.string(), ai: z.boolean() })).max(200),
  others: z.array(z.object({ name: upTo(120), amount: upTo(40) })).max(200),
})
export type Values = z.infer<typeof schema>

export const NEW_PERSON = { name: '', role: '', salary: '', time: '', unit: 'days', ai: true }
export const NEW_OTHER = { name: '', amount: '' }

export const toValues = (inputs?: EstimateInputs): Values => ({
  name: '',
  client_name: '',
  dedicated_days: '45',
  client_days: '60',
  rent_monthly: '',
  ai_per_person_month: '',
  margin_percent: '50',
  margin_mode: 'markup',
  pitch_price: '',
  actual_price: '',
  people: [],
  others: [],
  ...inputs,
  quote_date: inputs ? (inputs.quote_date ?? '') : toIndiaInput(new Date().toISOString()).slice(0, 10), // today in India
})

export const toBody = (values: Values): EstimateInputs => ({ ...values, quote_date: values.quote_date || null })

/** The fields that differ. A row list counts as one field, so it is sent whole if any row changed. */
export const changes = (before: EstimateInputs, after: EstimateInputs): Partial<EstimateInputs> =>
  Object.fromEntries(Object.entries(after).filter(([key, value]) => JSON.stringify(before[key as keyof EstimateInputs]) !== JSON.stringify(value)))
