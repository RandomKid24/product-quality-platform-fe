import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { useAddTodo } from '@/api/todos'
import { Button } from '@/components/ui/button'
import { PlusIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { showError } from '@/tickets/notices'
import { PRIORITIES } from './priorities'

const schema = z.object({
  text: z.string().trim().min(1, 'Write what you need to do.').max(300, 'Use 300 characters or fewer.'),
  priority: z.string(),
  due: z.string(),
})
const EMPTY = { text: '', priority: '2', due: '' }

export function AddTodo() {
  const add = useAddTodo()
  const { register, handleSubmit, control, reset, setError, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: EMPTY })

  const submit = handleSubmit(async ({ text, priority, due }) => {
    try {
      await add.mutateAsync({ text, priority: Number(priority), ...(due && { due }) })
      reset(EMPTY)
    } catch (error) {
      const fields = error instanceof ApiError ? Object.entries(error.fields ?? {}) : []
      const known = fields.filter(([name]) => name in EMPTY)
      for (const [name, messages] of known) setError(name as keyof typeof EMPTY, { message: messages[0] })
      if (known.length === 0) showError(error as Error)
    }
  })

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem_10rem_auto] sm:items-start">
      <Field label="New to-do" error={errors.text?.message}>
        <Input {...register('text')} maxLength={300} autoComplete="off" className="bg-card" />
      </Field>
      <Field label="Priority" error={errors.priority?.message}>
        <Controller control={control} name="priority" render={({ field }) => (
          <Select value={field.value} onValueChange={field.onChange}>
            <SelectTrigger aria-label="Priority" className="bg-card"><SelectValue /></SelectTrigger>
            <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p.number} value={String(p.number)}>{p.label}</SelectItem>)}</SelectContent>
          </Select>
        )} />
      </Field>
      <Field label="Due" error={errors.due?.message}>
        <Input type="date" {...register('due')} className="bg-card" />
      </Field>
      {/* The top margin lines the button up with the boxes, below their labels. */}
      <Button type="submit" className="h-(--control-h) sm:mt-5" disabled={add.isPending} loading={add.isPending}>
        {!add.isPending && <PlusIcon />} Add
      </Button>
    </form>
  )
}
