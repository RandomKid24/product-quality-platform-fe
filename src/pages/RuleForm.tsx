import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { z } from 'zod'
import { isStatus } from '@/api/client'
import { useMemberChoices, useProductChoices, useRule, useSaveRule, type Rule, type RuleBody } from '@/api/rules'
import { useCan } from '@/api/session'
import { useMeta, type Named, type Option } from '@/api/tickets'
import { SelectField } from '@/components/SelectField'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CheckIcon, ChevronLeftIcon, PlusIcon, WorkflowIcon, XIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { SkeletonText } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/components/ui/toast'
import { applyServerErrors } from '@/lib/formErrors'
import { namedOptions } from '@/lib/options'
import { cn } from '@/lib/utils'
import { NOTIFY_ONLY, NOT_RUN } from '@/rules/words'
import { showError } from '@/tickets/notices'

const MAX_WINDOW = 525600
const whole = (max: number) => (text: string) => /^\d+$/.test(text.trim()) && Number(text) >= 1 && Number(text) <= max

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(255, 'Use at most 255 characters.'),
  product: z.string().min(1, 'Choose a product.'),
  trigger_type: z.string(),
  severity: z.string(),
  threshold_count: z.string().refine(whole(1_000_000_000), 'Use a whole number, 1 or more.'),
  window_minutes: z.string().refine(whole(MAX_WINDOW), `Use a whole number from 1 to ${MAX_WINDOW}.`),
  action: z.string(),
  assign_to: z.string(),
  is_active: z.boolean(),
})
type Values = z.infer<typeof schema>

// A select cannot hold an empty value, so these words stand for "nothing chosen" and "every one".
const ALL = 'all'
const ANY = 'any'
const NOBODY = 'none'

const toValues = (rule?: Rule): Values => ({
  name: rule?.name ?? '',
  product: rule ? String(rule.product?.id ?? ALL) : '',
  trigger_type: rule?.trigger_type ?? 'error_threshold',
  severity: rule?.severity || ANY,
  threshold_count: String(rule?.threshold_count ?? 10),
  window_minutes: String(rule?.window_minutes ?? 60),
  action: rule?.action ?? 'create_ticket',
  assign_to: String(rule?.assign_to?.id ?? NOBODY),
  is_active: rule?.is_active ?? true,
})

const toBody = (v: Values): RuleBody => ({
  name: v.name.trim(),
  product: v.product === ALL ? null : Number(v.product),
  trigger_type: v.trigger_type,
  severity: v.severity === ANY ? '' : v.severity,
  threshold_count: Number(v.threshold_count),
  window_minutes: Number(v.window_minutes),
  action: v.action,
  assign_to: v.assign_to === NOBODY ? null : Number(v.assign_to),
  is_active: v.is_active,
})

/** The rule's own choice stays listed even if the list no longer has it, such as someone who left. */
const keeping = (options: Option[], current?: Named | null) =>
  !current || options.some((o) => o.value === String(current.id)) ? options : [...options, ...namedOptions([current])]

function Form({ rule, back }: { rule?: Rule; back: string }) {
  const navigate = useNavigate()
  const meta = useMeta().data
  // The server lets only owners and admins cover every product and has no flag for it (API_REQUESTS.md).
  const everything = useCan('manage_products')
  const products = useProductChoices()
  const people = useMemberChoices()
  const save = useSaveRule(rule?.id)
  const { register, control, handleSubmit, setError, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(rule) })
  const [trigger, action] = useWatch({ control, name: ['trigger_type', 'action'] })

  const submit = handleSubmit(async (values) => {
    let body: Partial<RuleBody> = toBody(values)
    if (rule) {
      const before = toBody(toValues(rule))
      body = Object.fromEntries(Object.entries(body).filter(([key, value]) => before[key as keyof RuleBody] !== value))
      if (Object.keys(body).length === 0) return void navigate(back, { replace: true })
    }
    try {
      await save.mutateAsync(body)
      toast.success(rule ? 'Rule saved.' : 'Rule created.')
      await navigate(back, { replace: true })
    } catch (error) {
      if (!applyServerErrors(error as Error, setError, Object.keys(schema.shape))) showError(error as Error)
    }
  })

  const productOptions = keeping(namedOptions(products.data ?? []), rule?.product)
  const peopleOptions = keeping(namedOptions((people.data ?? []).map((p) => ({ id: p.user_id, name: p.name }))), rule?.assign_to)
  const failed = products.error ?? people.error

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className={cn(glass, 'grid gap-4 p-4 sm:p-6')}>
      <Field label="Name" error={errors.name?.message}>
        <Input {...register('name')} className="bg-card" autoComplete="off" />
      </Field>
      {failed && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
          Could not load the choices. {failed.message}
          <Button type="button" size="sm" variant="outline" onClick={() => { void products.refetch(); void people.refetch() }}>Try again</Button>
        </div>
      )}
      <SelectField control={control} name="product" label="Product" error={errors.product?.message}
        disabled={!products.data} placeholder={products.data ? 'Choose a product' : 'Loading products'}
        options={[...(everything || (rule && !rule.product) ? [{ value: ALL, label: 'All products' }] : []), ...productOptions]} />
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <SelectField control={control} name="trigger_type" label="Trigger" options={meta?.rule_triggers ?? []} error={errors.trigger_type?.message} />
        <SelectField control={control} name="severity" label="Severity" options={[{ value: ANY, label: 'Any severity' }, ...(meta?.error_severities ?? [])]} error={errors.severity?.message} />
        <Field label="Number of times" error={errors.threshold_count?.message}>
          <Input {...register('threshold_count')} inputMode="numeric" className="bg-card" autoComplete="off" />
        </Field>
        <Field label="Time window in minutes" hint="60 is an hour, 1440 is a day." error={errors.window_minutes?.message}>
          <Input {...register('window_minutes')} inputMode="numeric" className="bg-card" autoComplete="off" />
        </Field>
      </div>
      {trigger === 'error_threshold' ? (
        <p className="text-sm text-muted-foreground">It fires for an error first seen inside the time window, once it has happened that many times.</p>
      ) : (
        <p role="status" className="text-sm text-warning">{NOT_RUN}</p>
      )}
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <SelectField control={control} name="action" label="Action" options={meta?.rule_actions ?? []} error={errors.action?.message} />
        <SelectField control={control} name="assign_to" label="Assign the ticket to" disabled={!people.data} error={errors.assign_to?.message}
          options={[{ value: NOBODY, label: 'Nobody' }, ...peopleOptions]} />
      </div>
      {action === 'notify_only' && <p role="status" className="text-sm text-muted-foreground">{NOTIFY_ONLY}</p>}
      <Controller control={control} name="is_active" render={({ field }) => (
        <label className="flex min-h-8 items-center gap-3 text-sm font-medium pointer-coarse:min-h-11">
          <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Rule is on" />
          Rule is on
        </label>
      )} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={save.isPending || save.isSuccess} loading={save.isPending}>
          {!save.isPending && (rule ? <CheckIcon /> : <PlusIcon />)} {rule ? 'Save changes' : 'Create rule'}
        </Button>
        <Button asChild variant="ghost"><Link to={back}><XIcon /> Cancel</Link></Button>
      </div>
    </form>
  )
}

function Page({ title, back, children }: { title: string; back: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to={back}><ChevronLeftIcon /> Back to rules</Link></Button>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">{title}</h1>
      {children}
    </div>
  )
}

const useBack = () => (useLocation().state as { back?: string } | null)?.back ?? '/automation'

export function NewRule() {
  const back = useBack()
  return <Page title="New rule" back={back}><Form back={back} /></Page>
}

const Missing = () => <EmptyState icon={<WorkflowIcon />} title="Rule not found" description="It does not exist, or you do not have access to it." />

function Edit({ id, back }: { id: number; back: string }) {
  const rule = useRule(id)
  if (isStatus(rule.error, 404)) return <Missing />
  if (rule.data) return <Form rule={rule.data} back={back} />
  return rule.isError ? (
    <ErrorState title="Could not load this rule" description={rule.error.message}>
      <Button onClick={() => void rule.refetch()}>Try again</Button>
    </ErrorState>
  ) : (
    <div role="status" aria-label="Loading rule"><SkeletonText lines={6} /></div>
  )
}

export function EditRule() {
  const { id = '' } = useParams()
  const back = useBack()
  return <Page title="Edit rule" back={back}>{/^\d{1,15}$/.test(id) ? <Edit key={id} id={Number(id)} back={back} /> : <Missing />}</Page>
}
