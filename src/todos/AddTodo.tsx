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

  return (
    // The layout follows the card's width: on Home it can be narrow on a wide screen.
    <div className="@container">
      <form onSubmit={(e) => void submit(e)} noValidate className="grid items-start gap-2 @[18rem]:grid-cols-2 @xl:grid-cols-[minmax(0,1fr)_8rem_10rem_auto]">
        <Field label="New to-do" error={errors.text?.message} className="@[18rem]:col-span-full @xl:col-span-1">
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
          <DateField control={control} name="due" clearable />
        </Field>
        {/* The top margin lines the button up with the boxes, below their labels. */}
        <Button type="submit" className="h-(--control-h) @[18rem]:col-span-full @xl:col-span-1 @xl:mt-5" disabled={add.isPending} loading={add.isPending}>
          {!add.isPending && <PlusIcon />} Add
        </Button>
      </form>
    </div>
  )
}
