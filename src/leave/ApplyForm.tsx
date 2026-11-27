import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { ApiError } from '@/api/client'
import { useApply, usePreview, type Application, type Balance } from '@/api/leave'
import { SelectField } from '@/components/SelectField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { SendIcon } from '@/components/ui/icons'
import { formProblem } from '@/lib/formErrors'
import { namedOptions } from '@/lib/options'
import { useDebounced } from '@/lib/useDebounced'
import { days } from './words'

const NAMES = ['policy_id', 'start_date', 'end_date', 'is_half_day', 'reason']
const BLANK: Application = { policy_id: '', start_date: '', end_date: '', is_half_day: false, reason: '' }
const WHOLE = /^(19|20)\d\d-\d\d-\d\d$/

/** What the server is asked to price, or null while there is not enough to ask about. */
function priced(v: Application): Application | null {
  const end = v.is_half_day ? v.start_date : v.end_date || v.start_date
  if (!v.policy_id || !WHOLE.test(v.start_date) || !WHOLE.test(end)) return null
  return { policy_id: v.policy_id, start_date: v.start_date, end_date: end, is_half_day: v.is_half_day, reason: '' }
}

export function ApplyForm({ balances }: { balances: Balance[] }) {
  const apply = useApply()
  const [problem, setProblem] = useState<string | null>(null)
  const { register, control, handleSubmit, reset, setError, setValue, formState: { errors, isSubmitting } } = useForm<Application>({ defaultValues: BLANK })
  const values = { ...BLANK, ...useWatch({ control }) }
  const now = priced(values)
  const key = JSON.stringify(now)
  const settled = useDebounced(key, 500)
  const preview = usePreview(JSON.parse(settled) as Application | null)
  // Only a price for exactly what is typed now counts.
  const current = !!now && key === settled
  const price = current ? preview.data : undefined
  const refusal = current && preview.error ? preview.error : null
  const fieldError = (name: keyof Application) =>
    errors[name]?.message ?? (refusal instanceof ApiError ? refusal.fields?.[name]?.join(' ') : undefined)
  const general = refusal && (!(refusal instanceof ApiError) || !refusal.fields || refusal.fields.__all__ ? refusal.message : null)

  const send = handleSubmit(async (input) => {
    if (!now || !price) return
    setProblem(null)
    try {
      await apply.mutateAsync({ ...now, reason: input.reason })
      reset(BLANK)
      toast.success('Leave requested')
    } catch (error) {
      setProblem(formProblem(error as Error, setError, NAMES))
    }
  })

  return (
    <form noValidate onSubmit={send} className="@container grid gap-3">
      <div className="grid items-start gap-3 @xl:grid-cols-3">
        <SelectField control={control} name="policy_id" label="Leave type" placeholder="Choose one" error={fieldError('policy_id')} options={namedOptions(balances.map((b) => b.policy))} />
        <Field label={values.is_half_day ? 'Day' : 'First day'} error={fieldError('start_date')}><Input type="date" {...register('start_date')} className="bg-card pointer-coarse:h-11" /></Field>
        {!values.is_half_day && (
          <Field label="Last day" error={fieldError('end_date')} hint="Empty means one day"><Input type="date" {...register('end_date')} min={values.start_date || undefined} className="bg-card pointer-coarse:h-11" /></Field>
        )}
      </div>
      <label className="flex min-h-8 items-center gap-2 text-sm pointer-coarse:min-h-11">
        <Checkbox checked={values.is_half_day} onCheckedChange={(on) => setValue('is_half_day', on === true)} /> Half day
      </label>
      <Field label="Reason (optional)" error={fieldError('reason')}><Textarea {...register('reason')} rows={2} className="bg-card" /></Field>
      <div aria-live="polite">
        {general ? <Alert variant="danger">{general}</Alert> : price ? (
          <div className="grid gap-1 rounded-lg border bg-card p-3 text-sm">
            <p className="font-semibold">{days(price.days)}: {price.paid} paid, {price.unpaid} unpaid</p>
            {price.reasons.map((reason) => <p key={reason} className="text-muted-foreground">{reason}</p>)}
            {price.clash_text && <p className="text-muted-foreground">{price.clash_text}</p>}
          </div>
        ) : now && !refusal ? (
          <div role="status" aria-label="Working out the days"><SkeletonText lines={2} /></div>
        ) : !now ? <p className="text-sm text-muted-foreground">Choose a leave type and a date to see how many days it takes.</p> : null}
      </div>
      {problem && <Alert variant="danger">{problem}</Alert>}
      <div><Button type="submit" disabled={!price || isSubmitting} className="pointer-coarse:h-11"><SendIcon /> Request leave</Button></div>
    </form>
  )
}
