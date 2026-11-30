import { DateField } from '@/components/DateInput'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { useSaveSalary, type Salary, type SalaryInput, type SalaryRow } from '@/api/payroll'
import { CheckRow } from '@/components/CheckRow'
import { Modal } from '@/components/Modal'
import { SelectField } from '@/components/SelectField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { CheckIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { formatDate, todayInIndia } from '@/lib/format'
import { formProblem } from '@/lib/formErrors'

type Mode = 'raise' | 'correct'
const schema = z.object({
  kind: z.enum(['monthly_salary', 'daily_rate']), amount: z.string().trim(), currency: z.string().trim(),
  effective_from: z.string(), is_on_payroll: z.boolean(), notes: z.string().trim(),
})
type Values = z.infer<typeof schema>

/** `base` fills the form. With no `base` it is the person's first rate. */
function SalaryForm({ row, mode, base, onClose }: { row: SalaryRow; mode: Mode; base: Salary | null; onClose: () => void }) {
  const save = useSaveSalary()
  const [problem, setProblem] = useState<string | null>(null)
  const raising = mode === 'raise' || !base
  const monthly = !base || !!base.monthly_salary
  const { register, control, handleSubmit, setError, setValue, formState: { errors, isSubmitting, dirtyFields } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      kind: monthly ? 'monthly_salary' : 'daily_rate',
      // A raise starts with an empty amount, so the old one is never saved again by mistake.
      amount: raising ? '' : ((monthly ? base.monthly_salary : base.daily_rate) ?? ''),
      currency: base?.currency ?? 'INR', effective_from: raising ? todayInIndia() : base.effective_from,
      is_on_payroll: base?.is_on_payroll ?? true, notes: raising ? '' : base.notes,
    },
  })
  const onPayroll = useWatch({ control, name: 'is_on_payroll' })
  const send = handleSubmit(async (values) => {
    setProblem(null)
    if (raising) {
      if (!values.amount) return setError('amount', { message: 'Enter the amount.' })
      if (!values.effective_from) return setError('effective_from', { message: 'Pick the day it starts.' })
      if (row.history.some((rate) => rate.effective_from === values.effective_from)) {
        return setError('effective_from', { message: 'A rate already starts that day. To change it, choose "Correct a rate".' })
      }
    }
    // Only what changed is sent; the server keeps the rest.
    const body: SalaryInput = { user_id: row.person.id, effective_from: values.effective_from }
    if (raising || dirtyFields.amount || dirtyFields.kind) body[values.kind] = values.amount
    if (!base || dirtyFields.currency) body.currency = values.currency
    if (!base || dirtyFields.is_on_payroll) body.is_on_payroll = values.is_on_payroll
    if (dirtyFields.notes) body.notes = values.notes
    if (!raising && Object.keys(body).length === 2) return onClose()
    try {
      await save.mutateAsync(body)
      toast.success(raising && base ? 'Raise added' : 'Salary saved')
      onClose()
    } catch (error) {
      // Both amount fields on the server are the one amount box here.
      const fields = error instanceof ApiError ? error.fields : undefined
      const amount = fields?.monthly_salary ?? fields?.daily_rate
      if (amount) setError('amount', { message: amount.join(' ') })
      const rest = formProblem(error as Error, setError, ['currency', 'effective_from', 'notes'])
      setProblem(amount && !fields?.__all__ ? null : rest)
    }
  })
  return (
    <form noValidate onSubmit={send} className="grid gap-3">
      <div className="grid items-start gap-3 sm:grid-cols-2">
        <SelectField control={control} name="kind" label="Paid" options={[{ value: 'monthly_salary', label: 'A monthly salary' }, { value: 'daily_rate', label: 'By the day' }]} />
        <Field label="Amount" error={errors.amount?.message}><Input {...register('amount')} inputMode="decimal" autoComplete="off" /></Field>
        <Field label="Currency" error={errors.currency?.message}><Input {...register('currency')} maxLength={8} autoComplete="off" /></Field>
        {raising && <Field label="Starts on" error={errors.effective_from?.message}><DateField control={control} name="effective_from" /></Field>}
      </div>
      <CheckRow label="On the payroll" checked={onPayroll} onChange={(on) => setValue('is_on_payroll', on, { shouldDirty: true })} />
      <Field label="Notes (optional)" error={errors.notes?.message}><Input {...register('notes')} autoComplete="off" /></Field>
      {problem && <Alert variant="danger">{problem}</Alert>}
      <Button type="submit" loading={isSubmitting} className="justify-self-start"><CheckIcon /> {raising && base ? 'Add raise' : mode === 'correct' && base ? 'Save correction' : 'Save salary'}</Button>
    </form>
  )
}

const MODES: [Mode, string, string][] = [
  ['raise', 'Add a raise', 'A new rate from a new date. Earlier pay stays as it was.'],
  ['correct', 'Correct a rate', 'Changes a rate you already entered, from the day it started.'],
]

export function SalaryDialog({ row, onClose }: { row: SalaryRow; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>('raise')
  const [rateId, setRateId] = useState(row.profile?.id)
  const corrected = row.history.find((rate) => rate.id === rateId) ?? row.profile
  const base = mode === 'raise' ? row.profile : corrected
  return (
    <Modal title={row.profile ? 'Change salary' : 'Set salary'} description={row.person.name} onClose={onClose}>
      {row.profile && (
        <fieldset className="grid gap-2">
          <legend className="sr-only">What are you changing?</legend>
          {MODES.map(([value, label, hint]) => (
            <label key={value} className="flex cursor-pointer gap-3 rounded-lg border bg-card p-3 text-sm has-checked:border-primary">
              <input type="radio" name="salary-mode" className="mt-1 shrink-0 self-start accent-primary" aria-label={label} checked={mode === value} onChange={() => setMode(value)} />
              <span><span className="block font-medium">{label}</span><span className="text-muted-foreground">{hint}</span></span>
            </label>
          ))}
        </fieldset>
      )}
      {mode === 'correct' && row.history.length > 1 && (
        <Field label="Which rate">
          <Select value={String(corrected?.id)} onValueChange={(value) => setRateId(Number(value))}>
            <SelectTrigger aria-label="Which rate" className="bg-card pointer-coarse:h-11"><SelectValue /></SelectTrigger>
            <SelectContent>{row.history.map((rate) => <SelectItem key={rate.id} value={String(rate.id)}>From {formatDate(rate.effective_from)}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
      )}
      {mode === 'correct' && base && <p className="text-sm text-muted-foreground">Correcting the rate that starts on {formatDate(base.effective_from)}.</p>}
      <SalaryForm key={`${mode}-${base?.id}`} row={row} mode={mode} base={base} onClose={onClose} />
    </Modal>
  )
}
