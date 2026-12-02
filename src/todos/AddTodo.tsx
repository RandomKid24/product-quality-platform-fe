import { DateField } from '@/components/DateInput'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { useAddTodo } from '@/api/todos'
import { Button } from '@/components/ui/button'
import { PlusIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { applyServerErrors } from '@/lib/formErrors'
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
      if (!applyServerErrors(error as Error, setError, Object.keys(EMPTY))) showError(error as Error)
    }
  })

  const hide = '[&>label]:sr-only' // the box says what it is; the label stays for screen readers
  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-2">
      <Field label="New to-do" error={errors.text?.message} className={hide}>
        <Input {...register('text')} maxLength={300} autoComplete="off" placeholder="Add a to-do" className="bg-card" />
      </Field>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-2">
        <Field label="Priority" error={errors.priority?.message} className={hide}>
          <Controller control={control} name="priority" render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger aria-label="Priority" className="bg-card"><SelectValue /></SelectTrigger>
              <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p.number} value={String(p.number)}>{p.label}</SelectItem>)}</SelectContent>
            </Select>
          )} />
        </Field>
        <Field label="Due" error={errors.due?.message} className={hide}>
          <DateField control={control} name="due" clearable />
        </Field>
        <Button type="submit" className="h-(--control-h)" disabled={add.isPending} loading={add.isPending}>
          {!add.isPending && <PlusIcon />} Add
        </Button>
      </div>
    </form>
  )
}
