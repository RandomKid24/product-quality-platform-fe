import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, type Control } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { useCreateSurvey } from '@/api/surveys'
import { useMeta, useTicketFilters, type Option } from '@/api/tickets'
import { Button } from '@/components/ui/button'
import { glass } from '@/components/ui/floating-shell'
import { ChevronLeftIcon, PlusIcon, XIcon } from '@/components/ui/icons'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { applyServerErrors } from '@/lib/formErrors'
import { namedOptions } from '@/lib/options'
import { cn } from '@/lib/utils'
import { showError } from '@/tickets/notices'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name.'),
  description: z.string(),
  survey_type: z.string(),
  status: z.string(),
  product: z.string().min(1, 'Choose a product.'),
})
type Values = z.infer<typeof schema>

function Choice({ control, name, label, options, error, placeholder, disabled }: { disabled?: boolean; control: Control<Values>; name: 'survey_type' | 'status' | 'product'; label: string; options: Option[]; error?: string; placeholder?: string }) {
  return (
    <Field label={label} error={error}>
      <Controller control={control} name={name} render={({ field }) => (
        <Select value={field.value} onValueChange={field.onChange}>
          <SelectTrigger aria-label={label} disabled={disabled} aria-invalid={!!error} className="bg-card pointer-coarse:h-11"><SelectValue placeholder={placeholder} /></SelectTrigger>
          <SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
        </Select>
      )} />
    </Field>
  )
}

export function NewSurvey() {
  const navigate = useNavigate()
  const meta = useMeta().data
  const choices = useTicketFilters() // every product this person can open
  const create = useCreateSurvey()
  const { register, control, handleSubmit, setError, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', description: '', survey_type: 'nps', status: 'draft', product: '' },
  })

  const submit = handleSubmit(async (values) => {
    try {
      const survey = await create.mutateAsync({ ...values, product: Number(values.product) })
      toast.success('Survey created.')
      await navigate(`/surveys/${survey.id}`, { replace: true })
    } catch (error) {
      if (!applyServerErrors(error as Error, setError, Object.keys(schema.shape))) showError(error as Error)
    }
  })

  return (
    <div className="mx-auto max-w-2xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to="/surveys"><ChevronLeftIcon /> Back to surveys</Link></Button>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">New survey</h1>
      <form noValidate onSubmit={(e) => void submit(e)} className={cn(glass, 'grid gap-4 p-4 sm:p-6')}>
        <Field label="Name" error={errors.name?.message}>
          <Input {...register('name')} className="bg-card" autoComplete="off" />
        </Field>
        <Field label="Description" hint="Optional." error={errors.description?.message}>
          <Textarea {...register('description')} className="min-h-24 bg-card" />
        </Field>
        <Choice control={control} name="product" label="Product" disabled={!choices.data} placeholder={choices.data ? 'Choose a product' : 'Loading products'} options={namedOptions(choices.data?.products ?? [])} error={errors.product?.message} />
        {choices.isError && <p role="alert" className="text-sm text-destructive">Could not load products. {choices.error.message}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Choice control={control} name="survey_type" label="Type" options={meta?.survey_types ?? []} error={errors.survey_type?.message} />
          <Choice control={control} name="status" label="Status" options={meta?.survey_statuses ?? []} error={errors.status?.message} />
        </div>
        <p className="text-sm text-muted-foreground">A survey cannot be edited later. You can only change its status.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={create.isPending} loading={create.isPending}>{!create.isPending && <PlusIcon />} Create survey</Button>
          <Button asChild variant="ghost"><Link to="/surveys"><XIcon /> Cancel</Link></Button>
        </div>
      </form>
    </div>
  )
}
