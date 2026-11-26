import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { useCreateLead } from '@/api/leads'
import { Button } from '@/components/ui/button'
import { glass } from '@/components/ui/floating-shell'
import { ChevronLeftIcon, PlusIcon, XIcon } from '@/components/ui/icons'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { applyServerErrors } from '@/lib/formErrors'
import { cn } from '@/lib/utils'
import { showError } from '@/tickets/notices'

const upTo = (max: number) => z.string().trim().max(max, `Use at most ${max} characters.`)
const schema = z.object({
  full_name: upTo(200).min(1, 'Enter the client name.'),
  details: upTo(10000).min(1, 'Enter the project info.'),
  company_name: upTo(200),
  industry: upTo(100),
  email: upTo(254), // the server checks the address and its message shows under the box
  phone: upTo(40),
})

export function NewLead() {
  const navigate = useNavigate()
  const create = useCreateLead()
  const { register, handleSubmit, setError, formState: { errors } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { full_name: '', details: '', company_name: '', industry: '', email: '', phone: '' },
  })
  const submit = handleSubmit(async (values) => {
    try {
      const lead = await create.mutateAsync(values)
      toast.success('Lead added.')
      await navigate(`/leads/${lead.id}`, { replace: true })
    } catch (error) {
      if (!applyServerErrors(error as Error, setError, Object.keys(schema.shape))) showError(error as Error)
    }
  })
  const box = (name: 'company_name' | 'industry' | 'email' | 'phone', label: string, type = 'text') => (
    <Field label={label} error={errors[name]?.message}>
      <Input {...register(name)} type={type} autoComplete="off" className="bg-card" />
    </Field>
  )
  return (
    <div className="mx-auto max-w-2xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to="/leads"><ChevronLeftIcon /> Back to leads</Link></Button>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Add lead</h1>
      <form noValidate onSubmit={(e) => void submit(e)} className={cn(glass, 'grid gap-4 p-4 sm:p-6')}>
        <Field label="Client name" error={errors.full_name?.message}>
          <Input {...register('full_name')} autoComplete="off" className="bg-card" />
        </Field>
        <Field label="Project info" error={errors.details?.message}>
          <Textarea {...register('details')} className="min-h-32 bg-card" />
        </Field>
        <p className="text-sm text-muted-foreground">The rest is optional. A lead cannot be edited later.</p>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          {box('company_name', 'Company')}
          {box('industry', 'Industry')}
          {box('email', 'Email', 'email')}
          {box('phone', 'Phone', 'tel')}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={create.isPending} disabled={create.isPending || create.isSuccess}>{!create.isPending && <PlusIcon />} Add lead</Button>
          <Button asChild variant="ghost"><Link to="/leads"><XIcon /> Cancel</Link></Button>
        </div>
      </form>
    </div>
  )
}
