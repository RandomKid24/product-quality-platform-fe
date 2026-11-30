import { DateField } from '@/components/DateInput'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch, type FieldValues, type UseFormSetError } from 'react-hook-form'
import { z } from 'zod'
import { addMilestone, addVersion, deleteMilestone, deleteVersion, toggleMilestone, useProductChange, type ProductDetail } from '@/api/products'
import { CheckRow } from '@/components/CheckRow'
import { Alert } from '@/components/ui/alert'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PlusIcon, RefreshIcon, TrashIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { formProblem } from '@/lib/formErrors'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Panel } from '@/profile/Panel'
import { showError } from '@/tickets/notices'

const MILESTONE: Record<string, string> = { upcoming: 'Upcoming', in_progress: 'In progress', completed: 'Completed', overdue: 'Overdue' }

interface Asking { title: string; run: () => void }

/** Keeps the confirm box outside the rows, so it can hand focus back after its row is gone. */
function useAsk() {
  const [asking, setAsking] = useState<Asking | null>(null)
  const dialog = (
    <AlertDialog open={!!asking} onOpenChange={(open) => !open && setAsking(null)} title={asking?.title ?? ''} description="This cannot be undone."
      confirmLabel="Delete" destructive onConfirm={() => asking?.run()} />
  )
  return { ask: setAsking, dialog }
}

const release = z.object({ version: z.string().trim().min(1, 'This is required.'), is_current: z.boolean() })

export function Versions({ product }: { product: ProductDetail }) {
  const add = useProductChange((body: z.infer<typeof release>) => addVersion(product.id, body))
  const remove = useProductChange((id: number) => deleteVersion(product.id, id))
  const { ask, dialog } = useAsk()
  const [problem, setProblem] = useState<string | null>(null)
  const form = useForm<z.infer<typeof release>>({ resolver: zodResolver(release), defaultValues: { version: '', is_current: false } })
  const current = useWatch({ control: form.control, name: 'is_current' })
  const submit = form.handleSubmit(async (values) => {
    setProblem(null)
    try {
      await add.mutateAsync(values)
      form.reset()
    } catch (error) {
      setProblem(formProblem(error as Error, form.setError as UseFormSetError<FieldValues>, ['version']))
    }
  })
  return (
    <Panel id="releases" title="Releases">
      {product.versions.length === 0 ? <p className="text-sm text-muted-foreground">No releases yet. Add the first one below.</p> : (
        <ul className="divide-y">
          {product.versions.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <span className="font-mono [overflow-wrap:anywhere]">{v.version}</span>
                {v.is_current && <Badge className="rounded-sm border-success/30! bg-card text-xs text-success">Current</Badge>}
                <span className="text-xs text-muted-foreground">{v.released_at ? `Released ${formatDate(v.released_at)}` : 'Not released yet'}</span>
              </span>
              <Button variant="ghost" size="sm" className="pointer-coarse:size-11" aria-label={`Delete release ${v.version}`} disabled={remove.isPending}
                onClick={() => ask({ title: `Delete release ${v.version}?`, run: () => remove.mutate(v.id, { onError: showError }) })}><TrashIcon /></Button>
            </li>
          ))}
        </ul>
      )}
      <form noValidate onSubmit={(e) => void submit(e)} className="mt-3 grid gap-2 border-t pt-3">
        <Field label="New release" error={form.formState.errors.version?.message}>
          <Input {...form.register('version')} className="bg-card" placeholder="1.0.0" autoComplete="off" />
        </Field>
        <CheckRow label="This is the current release" checked={current} onChange={(on) => form.setValue('is_current', on)} />
        {problem && <Alert variant="danger">{problem}</Alert>}
        <Button type="submit" variant="outline" className="justify-self-start bg-card pointer-coarse:h-11" loading={add.isPending} disabled={add.isPending}>{!add.isPending && <PlusIcon />} Add release</Button>
      </form>
      {dialog}
    </Panel>
  )
}

const milestone = z.object({
  name: z.string().trim().min(1, 'This is required.').max(255, 'Use 255 characters or fewer.'),
  target_date: z.string().min(1, 'Pick a date.'),
})

export function Milestones({ product }: { product: ProductDetail }) {
  const add = useProductChange((body: z.infer<typeof milestone> & { order: number }) => addMilestone(product.id, body))
  const toggle = useProductChange(toggleMilestone)
  const remove = useProductChange(deleteMilestone)
  const { ask, dialog } = useAsk()
  const [problem, setProblem] = useState<string | null>(null)
  const form = useForm<z.infer<typeof milestone>>({ resolver: zodResolver(milestone), defaultValues: { name: '', target_date: '' } })
  const submit = form.handleSubmit(async (values) => {
    setProblem(null)
    try {
      await add.mutateAsync({ ...values, order: Math.min(product.milestones.length + 1, 1000) })
      form.reset()
    } catch (error) {
      setProblem(formProblem(error as Error, form.setError as UseFormSetError<FieldValues>, ['name', 'target_date']))
    }
  })
  return (
    <Panel id="milestones" title="Milestones">
      {product.milestones.length === 0 ? <p className="text-sm text-muted-foreground">No milestones yet. Add the first one below.</p> : (
        <ul className="divide-y">
          {product.milestones.map((m) => (
            <li key={m.id} aria-label={m.name} className="flex flex-wrap items-center gap-2 py-2">
              <div className="grid min-w-0 flex-1 basis-40 gap-0.5">
                <span className="text-sm font-medium [overflow-wrap:anywhere]">{m.name}</span>
                {m.description && <span className="text-xs whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">{m.description}</span>}
                <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                  <span className={cn(m.status === 'overdue' && 'font-semibold text-destructive')}>{MILESTONE[m.status] ?? m.status}</span>
                  <span>Due {formatDate(m.target_date)}</span>
                </span>
              </div>
              {/* One click moves one step: upcoming, in progress, completed, upcoming. Off while it is on its way. */}
              <Button variant="outline" size="sm" className="bg-card pointer-coarse:h-11" aria-label={`Change status of ${m.name}`} disabled={toggle.isPending}
                onClick={(e) => { if (e.detail < 2) toggle.mutate(m.id, { onError: showError }) }}><RefreshIcon /> Next status</Button>
              <Button variant="ghost" size="sm" className="pointer-coarse:size-11" aria-label={`Delete milestone ${m.name}`} disabled={remove.isPending}
                onClick={() => ask({ title: `Delete the milestone “${m.name}”?`, run: () => remove.mutate(m.id, { onError: showError }) })}><TrashIcon /></Button>
            </li>
          ))}
        </ul>
      )}
      <form noValidate onSubmit={(e) => void submit(e)} className="mt-3 grid gap-2 border-t pt-3">
        <Field label="New milestone" error={form.formState.errors.name?.message}><Input {...form.register('name')} className="bg-card" autoComplete="off" /></Field>
        <Field label="Target date" error={form.formState.errors.target_date?.message}><DateField control={form.control} name="target_date" clearable /></Field>
        {problem && <Alert variant="danger">{problem}</Alert>}
        <Button type="submit" variant="outline" className="justify-self-start bg-card pointer-coarse:h-11" loading={add.isPending} disabled={add.isPending}>{!add.isPending && <PlusIcon />} Add milestone</Button>
      </form>
      {dialog}
    </Panel>
  )
}
