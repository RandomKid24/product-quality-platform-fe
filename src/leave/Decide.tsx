import { DateField } from '@/components/DateInput'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { isStatus } from '@/api/client'
import { useApprove, useReject, type QueueItem } from '@/api/leave'
import { SelectField } from '@/components/SelectField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { CheckIcon, XIcon } from '@/components/ui/icons'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { formProblem } from '@/lib/formErrors'
import { showError } from '@/tickets/notices'
import { approvalOf, NAMES, type Values } from './approval'
import { dateRange } from './words'

function Frame({ title, item, onClose, children }: { title: string; item: QueueItem; onClose: () => void; children: React.ReactNode }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{item.user.name}: {item.policy.name}, {dateRange(item)}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

export function ApproveDialog({ item, onClose }: { item: QueueItem; onClose: () => void }) {
  const approve = useApprove()
  const [problem, setProblem] = useState<string | null>(null)
  const { register, control, handleSubmit, setError, setValue, formState: { errors, isSubmitting } } = useForm<Values>({
    defaultValues: {
      start_date: item.start_date, end_date: item.end_date, is_half_day: item.is_half_day, split_mode: 'auto',
      paid_days: item.auto?.paid ?? item.paid_days, unpaid_days: item.auto?.unpaid ?? item.unpaid_days, note: '',
    },
  })
  const [manual, half] = [useWatch({ control, name: 'split_mode' }) === 'manual', useWatch({ control, name: 'is_half_day' })]
  const send = handleSubmit(async (values) => {
    setProblem(null)
    try {
      await approve.mutateAsync({ id: item.id, body: approvalOf(values, item) })
      toast.success('Leave approved')
      onClose()
    } catch (error) {
      // Someone else decided it first: the list reloads, so there is nothing left to edit.
      if (isStatus(error, 409)) {
        showError(error as Error)
        onClose()
      } else setProblem(formProblem(error as Error, setError, NAMES))
    }
  })
  return (
    <Frame title="Change and approve" item={item} onClose={onClose}>
      <form noValidate onSubmit={send} className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={half ? 'Day' : 'First day'} error={errors.start_date?.message}><DateField control={control} name="start_date" /></Field>
          {!half && <Field label="Last day" error={errors.end_date?.message}><DateField control={control} name="end_date" /></Field>}
        </div>
        <label className="flex min-h-8 items-center gap-2 text-sm pointer-coarse:min-h-11">
          <Checkbox checked={half} onCheckedChange={(on) => setValue('is_half_day', on === true)} /> Half day
        </label>
        <SelectField control={control} name="split_mode" label="Paid and unpaid" error={errors.split_mode?.message}
          options={[{ value: 'auto', label: 'Work it out from the limits' }, { value: 'manual', label: 'Set them myself' }]} />
        {manual && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Paid days" error={errors.paid_days?.message}><Input {...register('paid_days')} inputMode="decimal" autoComplete="off" /></Field>
            <Field label="Unpaid days" error={errors.unpaid_days?.message}><Input {...register('unpaid_days')} inputMode="decimal" autoComplete="off" /></Field>
          </div>
        )}
        <Field label="Note (optional)" error={errors.note?.message}><Textarea {...register('note')} rows={2} /></Field>
        {problem && <Alert variant="danger">{problem}</Alert>}
        <div><Button type="submit" disabled={isSubmitting} className="pointer-coarse:h-11"><CheckIcon /> Approve</Button></div>
      </form>
    </Frame>
  )
}

export function RejectDialog({ item, onClose }: { item: QueueItem; onClose: () => void }) {
  const reject = useReject()
  const [note, setNote] = useState('')
  const [problem, setProblem] = useState('')
  const send = () => reject.mutate({ id: item.id, note: note.trim() }, {
    onSuccess: () => {
      toast.success('Leave rejected')
      onClose()
    },
    onError: (error) => {
      if (!isStatus(error, 409)) return setProblem(error.message)
      showError(error)
      onClose()
    },
  })
  return (
    <Frame title="Reject this request?" item={item} onClose={onClose}>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); send() }}>
        <Field label="Note (optional)"><Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} /></Field>
        {problem && <Alert variant="danger">{problem}</Alert>}
        <div><Button type="submit" variant="destructive" disabled={reject.isPending} className="pointer-coarse:h-11"><XIcon /> Reject</Button></div>
      </form>
    </Frame>
  )
}
