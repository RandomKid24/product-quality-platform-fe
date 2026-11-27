import { zodResolver } from '@hookform/resolvers/zod'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { useMeta, useTicketFilters, type Named } from '@/api/tickets'
import { SelectField } from '@/components/SelectField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { formProblem } from '@/lib/formErrors'
import { namedOptions } from '@/lib/options'
import { NONE, schema, type EntryValues } from './values'

/** `onSave` gets everything and which fields were changed. The form clears itself after saving when `clear` is set. */
export function EntryForm({ defaults, current, clear, onSave, submit }: {
  defaults: EntryValues
  /** The entry's own product, which your list may not hold when it is a colleague's. */
  current?: Named | null
  clear?: boolean
  onSave: (values: EntryValues, changed: (keyof EntryValues)[]) => Promise<unknown>
  submit: ReactNode
}) {
  const meta = useMeta().data
  const mine = useTicketFilters().data?.products ?? []
  const products = current && !mine.some((p) => p.id === current.id) ? [...mine, current] : mine
  const [problem, setProblem] = useState<string | null>(null)
  const { register, control, handleSubmit, reset, setError, formState: { errors, isSubmitting, dirtyFields } } = useForm<EntryValues>({
    resolver: zodResolver(schema), defaultValues: defaults,
  })
  const changed = Object.keys(dirtyFields) as (keyof EntryValues)[]

  const save = handleSubmit(async (values) => {
    setProblem(null)
    try {
      await onSave(values, changed)
      if (clear) reset({ ...defaults, product: values.product, category: values.category })
    } catch (error) {
      setProblem(formProblem(error as Error, setError, Object.keys(schema.shape)))
    }
  })

  return (
    <form noValidate onSubmit={save} className="@container grid gap-3">
      <div className="grid items-start gap-3 @xl:grid-cols-[1fr_10rem]">
        <Field label="Task" error={errors.task_name?.message}><Input {...register('task_name')} autoComplete="off" className="bg-card" /></Field>
        <Field label="Time spent" error={errors.hours?.message} hint="1h 30m, 45m or 1.5"><Input {...register('hours')} autoComplete="off" className="bg-card" /></Field>
      </div>
      <div className="grid items-start gap-3 @xl:grid-cols-3">
        <SelectField control={control} name="product" label="Product" error={errors.product?.message} options={[{ value: NONE, label: 'No product' }, ...namedOptions(products)]} />
        <SelectField control={control} name="category" label="Category" error={errors.category?.message} options={meta?.dsr_categories ?? []} />
        <SelectField control={control} name="status" label="Status" error={errors.status?.message} options={meta?.dsr_statuses ?? []} />
      </div>
      <Field label="Notes (optional)" error={errors.notes?.message}>
        <Textarea {...register('notes')} rows={2} className="bg-card" />
      </Field>
      {problem && <Alert variant="danger">{problem}</Alert>}
      <div><Button type="submit" disabled={isSubmitting} className="pointer-coarse:h-11">{submit}</Button></div>
    </form>
  )
}
