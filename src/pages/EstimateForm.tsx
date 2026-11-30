import { DateField } from '@/components/DateInput'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState, type ReactNode } from 'react'
import { Controller, useFieldArray, useForm, useWatch, type FieldPath } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { isStatus } from '@/api/client'
import { useDeleteEstimate, useDuplicateEstimate, useEstimate, usePreview, useSaveEstimate, type Estimate } from '@/api/costing'
import { SelectField } from '@/components/SelectField'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CalculatorIcon, CheckIcon, ChevronLeftIcon, CopyIcon, FileTextIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { applyServerErrors } from '@/lib/formErrors'
import { useDebounced } from '@/lib/useDebounced'
import { cn } from '@/lib/utils'
import { Figures } from '@/costing/Figures'
import { changes, NEW_OTHER, NEW_PERSON, schema, toBody, toValues, type Values } from '@/costing/values'
import { showError } from '@/tickets/notices'

const PANEL = cn(glass, 'grid min-w-0 content-start gap-3 p-4 nav:p-5')
const MODES = [{ value: 'markup', label: 'Markup: add this % to our cost' }, { value: 'margin', label: 'Margin: this % of the price' }]
const UNITS = [{ value: 'days', label: 'Days' }, { value: 'hours', label: 'Hours' }]

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={PANEL}>
      <h2 id={id} className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Actions({ id, dirty }: { id: number; dirty: boolean }) {
  const navigate = useNavigate()
  const duplicate = useDuplicateEstimate()
  const remove = useDeleteEstimate()
  const [asking, setAsking] = useState(false)
  return (
    <div className="grid gap-1">
      <div className="flex flex-wrap items-center gap-2">
        {dirty ? (
          <Button type="button" variant="outline" size="sm" className="bg-card pointer-coarse:h-11" disabled><FileTextIcon /> Client quote</Button>
        ) : (
          <Button asChild variant="outline" size="sm" className="bg-card pointer-coarse:h-11"><Link to={`/costing/${id}/quote`}><FileTextIcon /> Client quote</Link></Button>
        )}
        <Button type="button" variant="outline" size="sm" className="bg-card pointer-coarse:h-11" disabled={dirty || duplicate.isPending} loading={duplicate.isPending}
          onClick={(event) => {
            if (event.detail > 1) return // a double click makes one copy
            duplicate.mutate(id, { onError: showError, onSuccess: (copy) => { toast.success('Copy made. You are now on the copy.'); void navigate(`/costing/${copy.id}`) } })
          }}>
          <CopyIcon /> Duplicate
        </Button>
        <Button type="button" variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive sm:ml-auto pointer-coarse:h-11"
          aria-label="Delete estimate" loading={remove.isPending || remove.isSuccess} onClick={() => setAsking(true)}>
          <TrashIcon /> Delete
        </Button>
      </div>
      {dirty && <p className="text-xs text-muted-foreground">Save your changes first: the client quote and the copy use the saved estimate.</p>}
      <AlertDialog open={asking} onOpenChange={setAsking} destructive title="Delete this estimate?" description="It is deleted for everyone. This cannot be undone." confirmLabel="Delete"
        onConfirm={() => remove.mutate(id, { onError: showError, onSuccess: () => { toast.success('Estimate deleted.'); void navigate('/costing', { replace: true }) } })} />
    </div>
  )
}

function Form({ saved }: { saved?: Estimate }) {
  const navigate = useNavigate()
  const save = useSaveEstimate(saved?.id)
  const { register, control, handleSubmit, setError, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(saved?.inputs) })
  const people = useFieldArray({ control, name: 'people' })
  const others = useFieldArray({ control, name: 'others' })
  const addPerson = useRef<HTMLButtonElement>(null)
  const addCost = useRef<HTMLButtonElement>(null)

  const typed = toBody(useWatch({ control }) as Values)
  const stored = saved ? toBody(toValues(saved.inputs)) : undefined
  const dirty = !!stored && Object.keys(changes(stored, typed)).length > 0
  const now = JSON.stringify(typed)
  const settled = useDebounced(now, 500)
  // An unchanged saved estimate already has its figures. Anything else is worked out by the server.
  const unchanged = !!stored && JSON.stringify(stored) === settled
  const preview = usePreview(settled, !unchanged)
  const result = unchanged ? saved!.result : (preview.data ?? saved?.result)
  const waiting = settled !== now || (!unchanged && preview.isFetching)

  const submit = handleSubmit(async (values) => {
    const body = toBody(values)
    const send = stored ? changes(stored, body) : body
    if (stored && Object.keys(send).length === 0) return void toast.success('Nothing to save.')
    try {
      const done = await save.mutateAsync(send)
      toast.success(saved ? 'Estimate saved.' : 'Estimate created.')
      if (saved) reset(toValues(done.inputs)) // the server drops empty rows and tidies numbers
      else await navigate(`/costing/${done.id}`, { replace: true })
    } catch (error) {
      if (!applyServerErrors(error as Error, setError, Object.keys(schema.shape))) showError(error as Error)
    }
  })

  const box = (name: FieldPath<Values>, label: string, message?: string, more?: { hint?: string; type?: string; inputMode?: 'decimal' | 'numeric' }) => (
    <Field label={label} error={message} hint={more?.hint}>
      <Input {...register(name)} type={more?.type ?? 'text'} inputMode={more?.inputMode} autoComplete="off" className="bg-card" />
    </Field>
  )

  return (
    <div className="grid gap-3">
      {saved && <Actions id={saved.id} dirty={dirty} />}
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-3">
          <Part id="project" title="Project">
            <div className="grid items-start gap-3 sm:grid-cols-2">
              {box('name', 'Project name', errors.name?.message)}
              {box('client_name', 'Client name', errors.client_name?.message)}
              <Field label="Quote date" error={errors.quote_date?.message}><DateField control={control} name="quote_date" clearable /></Field>
              {box('dedicated_days', 'Dedicated days', errors.dedicated_days?.message, { inputMode: 'numeric', hint: 'Days we work on it. Rent and AI tools follow this.' })}
              {box('client_days', 'Days told to the client', errors.client_days?.message, { inputMode: 'numeric' })}
            </div>
          </Part>
          <Part id="people" title="People">
            {people.fields.length === 0 && <p className="text-sm text-muted-foreground">Nobody added yet.</p>}
            <ul className="grid gap-3">
              {people.fields.map((row, i) => (
                <li key={row.id}>
                  <fieldset className="grid items-start gap-3 rounded-lg border bg-card p-3 sm:grid-cols-2">
                    <legend className="sr-only">Person {i + 1}</legend>
                    {box(`people.${i}.name`, `Name, person ${i + 1}`, errors.people?.[i]?.name?.message)}
                    {box(`people.${i}.role`, `Role, person ${i + 1}`, errors.people?.[i]?.role?.message, { hint: 'The client quote shows the role.' })}
                    {box(`people.${i}.salary`, `Monthly salary, person ${i + 1}`, errors.people?.[i]?.salary?.message, { inputMode: 'decimal' })}
                    <div className="grid grid-cols-[minmax(0,1fr)_7rem] items-start gap-2">
                      {box(`people.${i}.time`, `Time, person ${i + 1}`, errors.people?.[i]?.time?.message, { inputMode: 'decimal' })}
                      <SelectField control={control} name={`people.${i}.unit`} label={`Unit, person ${i + 1}`} options={UNITS} />
                    </div>
                    <Controller control={control} name={`people.${i}.ai`} render={({ field }) => (
                      <label className="flex min-h-8 items-center gap-2 text-sm pointer-coarse:min-h-11">
                        <Checkbox checked={field.value} onCheckedChange={(on) => field.onChange(on === true)} /> Uses AI tools
                      </label>
                    )} />
                    <Button type="button" variant="ghost" size="sm" className="justify-self-start text-destructive hover:bg-destructive/10 hover:text-destructive sm:justify-self-end pointer-coarse:h-11"
                      aria-label={`Remove person ${i + 1}`} onClick={() => { people.remove(i); addPerson.current?.focus() }}>
                      <TrashIcon /> Remove
                    </Button>
                  </fieldset>
                </li>
              ))}
            </ul>
            <Button ref={addPerson} type="button" variant="outline" size="sm" className="justify-self-start bg-card pointer-coarse:h-11" onClick={() => people.append(NEW_PERSON)}><PlusIcon /> Add person</Button>
          </Part>
          <Part id="others" title="Other costs">
            <ul className="grid gap-3">
              {others.fields.map((row, i) => (
                <li key={row.id} className="grid items-start gap-2 rounded-lg border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto]">
                  {box(`others.${i}.name`, `What it is, cost ${i + 1}`, errors.others?.[i]?.name?.message)}
                  {box(`others.${i}.amount`, `Amount, cost ${i + 1}`, errors.others?.[i]?.amount?.message, { inputMode: 'decimal' })}
                  <Button type="button" variant="ghost" size="sm" className="justify-self-start text-destructive hover:bg-destructive/10 hover:text-destructive sm:mt-6 pointer-coarse:h-11"
                    aria-label={`Remove cost ${i + 1}`} onClick={() => { others.remove(i); addCost.current?.focus() }}>
                    <TrashIcon /> Remove
                  </Button>
                </li>
              ))}
            </ul>
            <Button ref={addCost} type="button" variant="outline" size="sm" className="justify-self-start bg-card pointer-coarse:h-11" onClick={() => others.append(NEW_OTHER)}><PlusIcon /> Add cost</Button>
          </Part>
          <Part id="pricing" title="Costs and price">
            <div className="grid items-start gap-3 sm:grid-cols-2">
              {box('rent_monthly', 'Office rent a month', errors.rent_monthly?.message, { inputMode: 'decimal' })}
              {box('ai_per_person_month', 'AI tools per person a month', errors.ai_per_person_month?.message, { inputMode: 'decimal' })}
              <SelectField control={control} name="margin_mode" label="How to add profit" options={MODES} />
              {box('margin_percent', 'Percent', errors.margin_percent?.message, { inputMode: 'decimal' })}
              {box('pitch_price', 'Pitch price', errors.pitch_price?.message, { inputMode: 'decimal', hint: 'Optional. If filled, this is the quoted price.' })}
              {box('actual_price', 'Actual price', errors.actual_price?.message, { inputMode: 'decimal', hint: 'Optional. What the project was won for.' })}
            </div>
          </Part>
          {(errors.people?.message || errors.others?.message) && <p role="alert" className="text-sm text-destructive">{errors.people?.message || errors.others?.message}</p>}
          <div>
            <Button type="submit" loading={save.isPending} disabled={save.isPending || (!saved && save.isSuccess)}>
              {!save.isPending && (saved ? <CheckIcon /> : <PlusIcon />)} {saved ? 'Save changes' : 'Save estimate'}
            </Button>
          </div>
        </form>
        <section aria-labelledby="figures" aria-busy={waiting} className={cn(PANEL, 'lg:sticky lg:top-0')}>
          <div className="flex items-center justify-between gap-2">
            <h2 id="figures" className="text-base font-semibold">Figures</h2>
            <p aria-live="polite" className="text-xs text-muted-foreground">{waiting ? 'Updating…' : dirty ? 'Not saved yet' : ''}</p>
          </div>
          {preview.isError && !unchanged && (
            <div role="alert" className="grid justify-items-start gap-2 text-sm text-destructive">
              Could not work out the figures. {preview.error.message}
              <Button type="button" size="sm" variant="outline" onClick={() => void preview.refetch()}>Try again</Button>
            </div>
          )}
          {result ? <div className={cn('transition-opacity', waiting && 'opacity-60')}><Figures result={result} /></div>
            : !preview.isError && <div role="status" aria-label="Working out the figures"><SkeletonText lines={6} /></div>}
        </section>
      </div>
    </div>
  )
}

function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to="/costing"><ChevronLeftIcon /> Back to estimates</Link></Button>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{title}</h1>
      {children}
    </div>
  )
}

export const NewEstimate = () => <Page title="New estimate"><Form /></Page>

const Missing = () => <EmptyState icon={<CalculatorIcon />} title="Estimate not found" description="It does not exist, or it was deleted." />

function Edit({ id }: { id: number }) {
  const estimate = useEstimate(id)
  const data = estimate.data
  return (
    <Page title={data?.inputs.name || 'Estimate'}>
      {isStatus(estimate.error, 404) ? <Missing /> : data ? <Form saved={data} /> : estimate.isError ? (
        <ErrorState title="Could not load this estimate" description={estimate.error.message}>
          <Button onClick={() => void estimate.refetch()}>Try again</Button>
        </ErrorState>
      ) : (
        <div role="status" aria-label="Loading estimate"><SkeletonText lines={8} /></div>
      )}
    </Page>
  )
}

export function EditEstimate() {
  const { id = '' } = useParams()
  return /^\d{1,15}$/.test(id) ? <Edit key={id} id={Number(id)} /> : <Page title="Estimate"><Missing /></Page>
}
