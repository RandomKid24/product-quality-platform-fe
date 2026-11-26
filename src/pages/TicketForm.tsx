import { zodResolver } from '@hookform/resolvers/zod'
import type { ComponentProps, ReactNode } from 'react'
import { Controller, useController, useForm, useWatch, type Control, type FieldValues, type Path, type UseFormSetError } from 'react-hook-form'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { z } from 'zod'
import { ApiError, isStatus } from '@/api/client'
import { useChangeTicket, useCreateTicket, useMeta, usePeople, useTicket, useTicketFilters, type Option, type TicketDetail } from '@/api/tickets'
import { glass } from '@/components/ui/floating-shell'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ErrorState } from '@/components/ui/error-state'
import { ChevronLeftIcon } from '@/components/ui/icons'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SkeletonText } from '@/components/ui/skeleton'
import { showWarning } from '@/tickets/notices'
import { Missing } from './TicketDetail'

const basics = z.object({
  title: z.string().trim().min(1, 'Enter a title.').max(500, 'Use at most 500 characters.'),
  description: z.string(),
  type: z.string(),
})
const creation = basics.extend({ priority: z.string(), product: z.string(), assignees: z.array(z.number()), deadline: z.string() })
type Basics = z.infer<typeof basics>
type Creation = z.infer<typeof creation>

const NO_PRODUCT = 'none'
const FORM = `${glass} grid gap-4 p-4 sm:p-6`

/** Puts the server's messages on their fields. The summary message is shown by the form. */
function applyServerErrors<T extends FieldValues>(error: Error, setError: UseFormSetError<T>, names: string[]) {
  if (!(error instanceof ApiError) || !error.fields) return
  for (const [name, messages] of Object.entries(error.fields))
    if (names.includes(name)) setError(name as Path<T>, { message: [messages].flat().join(' ') })
}

type ChoiceProps<T extends FieldValues> = Omit<ComponentProps<typeof SelectTrigger>, 'value' | 'onChange' | 'name'> & {
  control: Control<T>; name: Path<T>; options: Option[]; onPicked?: () => void
}

/** A befui select that is a form field. befui's Field gives it the id and the error through the rest of the props. */
function Choice<T extends FieldValues>({ control, name, options, onPicked, ...trigger }: ChoiceProps<T>) {
  const { field } = useController({ control, name })
  return (
    <Select value={field.value} onValueChange={(value) => { field.onChange(value); onPicked?.() }}>
      <SelectTrigger {...trigger} className="bg-card pointer-coarse:h-11"><SelectValue /></SelectTrigger>
      <SelectContent>
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

function Page({ title, back, backLabel, children }: { title: string; back: string; backLabel: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2">
        <Link to={back}><ChevronLeftIcon /> {backLabel}</Link>
      </Button>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">{title}</h1>
      {children}
    </div>
  )
}

const Buttons = ({ saving, label, cancel, state }: { saving: boolean; label: string; cancel: string; state?: unknown }) => (
  <div className="flex flex-wrap gap-2">
    <Button type="submit" loading={saving} className="pointer-coarse:h-11">{label}</Button>
    <Button asChild variant="ghost" className="pointer-coarse:h-11"><Link to={cancel} state={state}>Cancel</Link></Button>
  </div>
)

const Problem = ({ error }: { error: Error | null }) =>
  error && <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{error.message}</p>

export function NewTicket() {
  const navigate = useNavigate()
  const meta = useMeta().data
  const products = useTicketFilters().data?.products ?? []
  const create = useCreateTicket()
  const { register, control, handleSubmit, setError, setValue, formState: { errors } } = useForm<Creation>({
    resolver: zodResolver(creation),
    defaultValues: { title: '', description: '', type: 'bug', priority: 'medium', product: NO_PRODUCT, assignees: [], deadline: '' },
  })
  const product = useWatch({ control, name: 'product' })
  const productId = product === NO_PRODUCT ? null : Number(product)
  const people = usePeople(productId)

  const submit = handleSubmit((values) =>
    create.mutate(
      { ...values, product: productId, deadline: values.deadline || null },
      {
        onError: (error) => applyServerErrors(error, setError, Object.keys(creation.shape)),
        onSuccess: (saved) => {
          showWarning(saved)
          void navigate(`/tickets/${saved.id}`, { replace: true })
        },
      },
    ),
  )

  return (
    <Page title="New ticket" back="/tickets" backLabel="Back to tickets">
      <form noValidate onSubmit={(event) => void submit(event)} className={FORM}>
        <Problem error={create.error} />
        <Field label="Title" error={errors.title?.message}>
          <Input {...register('title')} className="bg-card" autoFocus />
        </Field>
        <Field label="Description" error={errors.description?.message}>
          <Textarea {...register('description')} className="min-h-40 bg-card" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type" error={errors.type?.message}>
            <Choice control={control} name="type" options={meta?.ticket_types ?? []} />
          </Field>
          <Field label="Priority" error={errors.priority?.message}>
            <Choice control={control} name="priority" options={meta?.ticket_priorities ?? []} />
          </Field>
          <Field label="Product" error={errors.product?.message}>
            <Choice
              control={control}
              name="product"
              options={[{ value: NO_PRODUCT, label: 'No product' }, ...products.map((p) => ({ value: String(p.id), label: p.name }))]}
              onPicked={() => setValue('assignees', [])} // another product has other people
            />
          </Field>
          <Field label="Deadline (India time, optional)" error={errors.deadline?.message}>
            <Input {...register('deadline')} type="datetime-local" className="bg-card" />
          </Field>
        </div>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-[13px] font-medium">Assignees (optional)</legend>
          {people.isError ? (
            <p role="alert" className="text-sm text-destructive">{people.error.message}</p>
          ) : !people.data ? (
            <div role="status" aria-label="Loading people"><SkeletonText lines={2} /></div>
          ) : people.data.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nobody can be assigned.</p>
          ) : (
            <Controller control={control} name="assignees" render={({ field }) => (
              <div className="flex flex-wrap gap-x-6 gap-y-1">
                {people.data.map((person) => (
                  <label key={person.id} className="flex min-h-8 items-center gap-2 text-sm pointer-coarse:min-h-11">
                    <Checkbox checked={field.value.includes(person.id)}
                      onCheckedChange={(on) => field.onChange(on === true ? [...field.value, person.id] : field.value.filter((id) => id !== person.id))} />
                    {person.name}
                  </label>
                ))}
              </div>
            )} />
          )}
          {errors.assignees?.message && <p className="text-xs text-destructive">{errors.assignees.message}</p>}
        </fieldset>
        <Buttons saving={create.isPending || create.isSuccess} label="Create ticket" cancel="/tickets" />
      </form>
    </Page>
  )
}

// Status, priority, assignees and deadline are changed on the ticket page itself.
function EditForm({ ticket, back }: { ticket: TicketDetail; back?: string }) {
  const navigate = useNavigate()
  const meta = useMeta().data
  const page = `/tickets/${ticket.id}`
  const { register, control, handleSubmit, setError, formState: { errors, dirtyFields } } = useForm<Basics>({
    resolver: zodResolver(basics),
    defaultValues: { title: ticket.title, description: ticket.description, type: ticket.type },
  })
  const leave = () => navigate(page, { replace: true, state: { back } })
  const save = useChangeTicket(ticket.id, {
    saved: (saved) => { showWarning(saved); void leave() },
    failed: (error) => applyServerErrors(error, setError, Object.keys(basics.shape)),
  })
  const submit = handleSubmit((values) => {
    const changed = Object.fromEntries(Object.entries(values).filter(([name]) => dirtyFields[name as keyof Basics]))
    if (Object.keys(changed).length === 0) return void leave()
    save.mutate({ method: 'PATCH', path: '', body: changed })
  })
  return (
    <form noValidate onSubmit={(event) => void submit(event)} className={FORM}>
      <Problem error={save.error} />
      <Field label="Title" error={errors.title?.message}>
        <Input {...register('title')} className="bg-card" />
      </Field>
      <Field label="Description" error={errors.description?.message}>
        <Textarea {...register('description')} className="min-h-64 bg-card" />
      </Field>
      <Field label="Type" error={errors.type?.message}>
        <Choice control={control} name="type" options={meta?.ticket_types ?? []} />
      </Field>
      <Buttons saving={save.isPending} label="Save changes" cancel={page} state={{ back }} />
    </form>
  )
}

function Edit({ id }: { id: number }) {
  const ticket = useTicket(id)
  const back = (useLocation().state as { back?: string } | null)?.back
  if (isStatus(ticket.error, 404)) return <Missing />
  return (
    <Page title="Edit ticket" back={`/tickets/${id}`} backLabel="Back to the ticket">
      {ticket.data ? (
        <EditForm ticket={ticket.data} back={back} />
      ) : ticket.isError ? (
        <ErrorState title="Could not load this ticket" description={ticket.error.message}>
          <Button onClick={() => void ticket.refetch()}>Try again</Button>
        </ErrorState>
      ) : (
        <div role="status" aria-label="Loading ticket"><SkeletonText lines={6} /></div>
      )}
    </Page>
  )
}

export function EditTicket() {
  const { id = '' } = useParams()
  return /^\d{1,15}$/.test(id) ? <Edit key={id} id={Number(id)} /> : <Missing />
}
