import { DateField } from '@/components/DateInput'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState, type ReactNode } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import type { ExpenseInput } from '@/api/expenses'
import { useMeta, type Named } from '@/api/tickets'
import { SelectField } from '@/components/SelectField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { PlusIcon, TrashIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { formProblem } from '@/lib/formErrors'
import { formatMoney, groupAmount, groupAmountInput } from '@/lib/format'
import { namedOptions } from '@/lib/options'
import { cn } from '@/lib/utils'
import { joinItems, splitItems, toPaise, totalOf } from './items'

const NOTE_MAX = 255

// One amount stays text from the box to the server, which reads it, commas and all. Several are added up here
// (`items.ts`), so each must be a plain amount.
const schema = z.object({
  items: z.array(z.object({ amount: z.string().trim().min(1, 'Enter the amount.'), what: z.string().trim() })),
  paid_by: z.string().min(1, 'Choose who paid.'),
  date: z.string().min(1, 'Choose the date.'),
  category: z.string(),
  category_other: z.string().trim(),
}).superRefine(({ items }, ctx) => {
  if (items.length < 2) return
  items.forEach((item, i) => {
    if (item.amount && !toPaise(item.amount)) ctx.addIssue({ code: 'custom', path: ['items', i, 'amount'], message: 'Enter an amount like 700 or 700.50.' })
    if (!item.what) ctx.addIssue({ code: 'custom', path: ['items', i, 'what'], message: 'Say what it was for.' })
  })
  if (joinItems(items).note.length > NOTE_MAX) ctx.addIssue({ code: 'custom', path: ['items', items.length - 1, 'what'], message: 'The list is too long to save. Use shorter words or a second expense.' })
})
type FormValues = z.infer<typeof schema>
export type ExpenseValues = Omit<FormValues, 'items'> & { amount: string; note: string }

export function ExpenseForm({ defaults, people, onSave, submit }: {
  defaults: ExpenseValues
  people: Named[]
  /** Gets only what changed when editing; everything when `defaults` are untouched starting values. */
  onSave: (all: ExpenseInput, changed: Partial<ExpenseInput>) => Promise<unknown>
  submit: ReactNode
}) {
  const categories = useMeta().data?.expense_categories ?? []
  const [problem, setProblem] = useState<string | null>(null)
  const { amount: startAmount, note: startNote, ...rest } = defaults
  const start = splitItems(groupAmount(startAmount), startNote)
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting, dirtyFields } } = useForm<FormValues>({
    resolver: zodResolver(schema), defaultValues: { ...rest, items: start },
  })
  const rows = useFieldArray({ control, name: 'items' })
  const items = useWatch({ control, name: 'items' })
  const category = useWatch({ control, name: 'category' })
  const addRow = useRef<HTMLButtonElement>(null)
  // A trip takes several costs. Rows already typed stay when the category changes.
  const several = category === 'trip' || rows.fields.length > 1
  const changedNames = (Object.keys(dirtyFields) as (keyof FormValues)[]).filter((key) => key !== 'items')

  const send = handleSubmit(async ({ items, ...values }) => {
    setProblem(null)
    const all: ExpenseInput = { ...values, ...joinItems(items), paid_by: Number(values.paid_by) }
    const before = joinItems(start)
    const changed: Partial<ExpenseInput> = Object.fromEntries(changedNames.map((key) => [key, all[key as keyof ExpenseInput]]))
    if (all.amount !== before.amount) changed.amount = all.amount
    if (all.note !== before.note) changed.note = all.note
    try {
      await onSave(all, changed)
    } catch (error) {
      // The server's amount and note are the first row here.
      const own = { amount: 'items.0.amount', note: 'items.0.what' } as const
      setProblem(formProblem<ExpenseValues>(error as Error, (name, found) => setError(name === 'amount' || name === 'note' ? own[name] : name, found), Object.keys(defaults)))
    }
  })

  const amountInput = (i: number, label?: string) => {
    const amount = register(`items.${i}.amount`)
    return <Input {...amount} aria-label={label} onChange={(event) => { groupAmountInput(event.target); void amount.onChange(event) }} inputMode="decimal" autoComplete="off" className="bg-card" />
  }
  const whatInput = (i: number, label?: string) => <Input {...register(`items.${i}.what`)} aria-label={label} maxLength={NOTE_MAX} className="bg-card" />

  return (
    <form noValidate onSubmit={send} className="grid gap-3 sm:grid-cols-2">
      {!several && <Field label="Amount (₹)" error={errors.items?.[0]?.amount?.message}>{amountInput(0)}</Field>}
      <SelectField control={control} name="paid_by" label="Who paid" placeholder="Choose a person" options={namedOptions(people)} error={errors.paid_by?.message} />
      <Field label="Date" error={errors.date?.message}><DateField control={control} name="date" /></Field>
      <SelectField control={control} name="category" label="Category" options={categories} error={errors.category?.message} />
      {category === 'other' && <Field label="What kind" error={errors.category_other?.message}><Input {...register('category_other')} maxLength={60} className="bg-card" /></Field>}
      {!several ? <Field label="Note (optional)" error={errors.items?.[0]?.what?.message} className="sm:col-span-2">{whatInput(0)}</Field> : (
        <div role="group" aria-label="Costs" className="grid gap-2 sm:col-span-2">
          {rows.fields.map((row, i) => (
            <div key={row.id} className="flex items-start gap-2">
              <Field label={i === 0 ? 'Amount (₹)' : undefined} error={errors.items?.[i]?.amount?.message} className="w-28 shrink-0 sm:w-40">{amountInput(i, i === 0 ? undefined : `Amount ${i + 1}`)}</Field>
              <Field label={i === 0 ? 'What for' : undefined} error={errors.items?.[i]?.what?.message} className="min-w-0 flex-1">{whatInput(i, i === 0 ? undefined : `What for ${i + 1}`)}</Field>
              {rows.fields.length > 1 && (
                <Button type="button" variant="ghost" size="icon" className={cn('shrink-0 pointer-coarse:size-11', i === 0 && 'mt-5')}
                  aria-label={`Remove cost ${i + 1}`} onClick={() => { rows.remove(i); addRow.current?.focus() }}><TrashIcon /></Button>
              )}
            </div>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button ref={addRow} type="button" variant="outline" size="sm" className="bg-card pointer-coarse:h-11" onClick={() => rows.append({ amount: '', what: '' })}><PlusIcon /> Add another cost</Button>
            {rows.fields.length > 1 && <p aria-live="polite" className="text-sm text-muted-foreground">Total <span className="text-lg font-semibold text-foreground">{formatMoney(totalOf(items))}</span></p>}
          </div>
        </div>
      )}
      {problem && <Alert variant="danger" className="sm:col-span-2">{problem}</Alert>}
      <div className="sm:col-span-2"><Button type="submit" disabled={isSubmitting} className="pointer-coarse:h-11">{submit}</Button></div>
    </form>
  )
}
