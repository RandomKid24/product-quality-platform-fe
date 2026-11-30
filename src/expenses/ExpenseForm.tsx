import { DateField } from '@/components/DateInput'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState, type ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import type { ExpenseInput } from '@/api/expenses'
import { useMeta, type Named } from '@/api/tickets'
import { SelectField } from '@/components/SelectField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { formProblem } from '@/lib/formErrors'
import { groupAmount, groupAmountInput } from '@/lib/format'
import { namedOptions } from '@/lib/options'

// The amount stays text from the box to the server. The server reads it, commas and all.
const schema = z.object({
  amount: z.string().trim().min(1, 'Enter the amount.'),
  paid_by: z.string().min(1, 'Choose who paid.'),
  date: z.string().min(1, 'Choose the date.'),
  category: z.string(),
  category_other: z.string().trim(),
  note: z.string().trim(),
})
export type ExpenseValues = z.infer<typeof schema>

export function ExpenseForm({ defaults, people, onSave, submit }: {
  defaults: ExpenseValues
  people: Named[]
  /** Gets only what changed when editing; everything when `defaults` are untouched starting values. */
  onSave: (all: ExpenseInput, changed: Partial<ExpenseInput>) => Promise<unknown>
  submit: ReactNode
}) {
  const categories = useMeta().data?.expense_categories ?? []
  const [problem, setProblem] = useState<string | null>(null)
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting, dirtyFields } } = useForm<ExpenseValues>({
    resolver: zodResolver(schema), defaultValues: { ...defaults, amount: groupAmount(defaults.amount) },
  })
  const other = useWatch({ control, name: 'category' }) === 'other'
  const amount = register('amount')
  const changedNames = Object.keys(dirtyFields) as (keyof ExpenseValues)[]

  const send = handleSubmit(async (values) => {
    setProblem(null)
    const all: ExpenseInput = { ...values, paid_by: Number(values.paid_by) }
    try {
      await onSave(all, Object.fromEntries(changedNames.map((key) => [key, all[key]])))
    } catch (error) {
      setProblem(formProblem(error as Error, setError, Object.keys(schema.shape)))
    }
  })

  return (
    <form noValidate onSubmit={send} className="grid gap-3 sm:grid-cols-2">
      <Field label="Amount (₹)" error={errors.amount?.message}><Input {...amount} onChange={(event) => { groupAmountInput(event.target); void amount.onChange(event) }} inputMode="decimal" autoComplete="off" className="bg-card" /></Field>
      <SelectField control={control} name="paid_by" label="Who paid" placeholder="Choose a person" options={namedOptions(people)} error={errors.paid_by?.message} />
      <Field label="Date" error={errors.date?.message}><DateField control={control} name="date" /></Field>
      <SelectField control={control} name="category" label="Category" options={categories} error={errors.category?.message} />
      {other && <Field label="What kind" error={errors.category_other?.message}><Input {...register('category_other')} maxLength={60} className="bg-card" /></Field>}
      <Field label="Note (optional)" error={errors.note?.message} className="sm:col-span-2"><Input {...register('note')} maxLength={255} className="bg-card" /></Field>
      {problem && <Alert variant="danger" className="sm:col-span-2">{problem}</Alert>}
      <div className="sm:col-span-2"><Button type="submit" disabled={isSubmitting} className="pointer-coarse:h-11">{submit}</Button></div>
    </form>
  )
}
