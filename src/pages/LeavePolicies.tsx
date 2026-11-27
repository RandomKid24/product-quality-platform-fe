import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { useAddPolicy, useEditPolicy, usePolicies, type Policy, type PolicyInput } from '@/api/leave'
import { LoadingRows } from '@/components/list'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CalendarDaysIcon, CheckIcon, EditIcon, PlusIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { formProblem } from '@/lib/formErrors'
import { cn } from '@/lib/utils'
import { LeaveHeader } from '@/leave/parts'

const CAPS = [
  { name: 'max_days_per_year', label: 'Paid days a year' },
  { name: 'max_days_per_month', label: 'Paid days a month' },
  { name: 'max_consecutive_days', label: 'Paid days in one go' },
] as const
const cap = z.string().trim()
const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name.'), is_paid: z.boolean(),
  max_days_per_year: cap, max_days_per_month: cap, max_consecutive_days: cap,
})
type Values = z.infer<typeof schema>

/** A blank box means no limit, which the server reads as null. */
const inputOf = (v: Values): PolicyInput => ({
  ...v, max_days_per_year: v.max_days_per_year || null, max_days_per_month: v.max_days_per_month || null, max_consecutive_days: v.max_consecutive_days || null,
})

function PolicyDialog({ policy, onClose }: { policy: Policy | null; onClose: () => void }) {
  const add = useAddPolicy()
  const edit = useEditPolicy(policy?.id ?? 0)
  const [problem, setProblem] = useState<string | null>(null)
  const { register, control, handleSubmit, setError, setValue, formState: { errors, isSubmitting, dirtyFields } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: policy?.name ?? '', is_paid: policy?.is_paid ?? true, max_days_per_year: policy?.max_days_per_year ?? '',
      max_days_per_month: policy?.max_days_per_month ?? '', max_consecutive_days: policy?.max_consecutive_days ?? '',
    },
  })
  const paid = useWatch({ control, name: 'is_paid' })
  const changed = Object.keys(dirtyFields) as (keyof Values)[]
  const send = handleSubmit(async (values) => {
    setProblem(null)
    const all = inputOf(values)
    try {
      if (!policy) await add.mutateAsync(all)
      else if (changed.length) await edit.mutateAsync(Object.fromEntries(changed.map((key) => [key, all[key]])))
      if (!policy || changed.length) toast.success('Leave type saved')
      onClose()
    } catch (error) {
      setProblem(formProblem(error as Error, setError, Object.keys(schema.shape)))
    }
  })
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{policy ? 'Edit leave type' : 'New leave type'}</DialogTitle>
          <DialogDescription>Leave a limit empty for no limit. Days over a limit are accepted as unpaid.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={send} className="grid gap-3">
          <Field label="Name" error={errors.name?.message}><Input {...register('name')} autoComplete="off" /></Field>
          <label className="flex min-h-8 items-center gap-2 text-sm pointer-coarse:min-h-11">
            <Checkbox checked={paid} onCheckedChange={(on) => setValue('is_paid', on === true, { shouldDirty: true })} /> Paid leave
          </label>
          {CAPS.map(({ name, label }) => (
            <Field key={name} label={label} error={errors[name]?.message}><Input {...register(name)} inputMode="decimal" autoComplete="off" placeholder="No limit" /></Field>
          ))}
          {problem && <Alert variant="danger">{problem}</Alert>}
          <div><Button type="submit" disabled={isSubmitting} className="pointer-coarse:h-11"><CheckIcon /> Save</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function LeavePolicies() {
  const policies = usePolicies()
  const [editing, setEditing] = useState<Policy | 'new' | null>(null)
  const rows = policies.data?.results
  const add = <Button onClick={() => setEditing('new')}><PlusIcon /> Add leave type</Button>

  return (
    <div className="mx-auto max-w-4xl">
      <LeaveHeader />
      {policies.isError ? (
        <ErrorState title="Could not load leave types" description={policies.error.message}><Button onClick={() => void policies.refetch()}>Try again</Button></ErrorState>
      ) : !rows ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading leave types" /></div>
      ) : rows.length === 0 ? (
        <EmptyState icon={<CalendarDaysIcon />} title="No leave types yet" description="Add one so people can request leave." action={add} />
      ) : (
        <>
          <div className="mb-3">{add}</div>
          <ul className={cn(glass, 'divide-y overflow-hidden')}>
            {rows.map((p) => (
              <li key={p.id} aria-label={p.name} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="text-sm font-semibold [overflow-wrap:anywhere]">{p.name} <span className="font-normal text-muted-foreground">({p.is_paid ? 'paid' : 'unpaid'})</span></p>
                  <p className="text-xs text-muted-foreground">{CAPS.map(({ name, label }) => `${label}: ${p[name] ?? 'no limit'}`).join(' · ')}</p>
                </div>
                <Button variant="outline" size="sm" className="bg-card pointer-coarse:h-11" onClick={() => setEditing(p)}><EditIcon /> Edit</Button>
              </li>
            ))}
          </ul>
        </>
      )}
      {editing && <PolicyDialog policy={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
