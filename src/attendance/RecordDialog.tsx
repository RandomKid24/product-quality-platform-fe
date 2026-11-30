import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { isStatus } from '@/api/client'
import { useAddRecord, useEditRecord, useRecord, type AttendanceRecord, type RecordInput } from '@/api/attendance'
import { Modal } from '@/components/Modal'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { DateTimeField } from '@/components/DateTimeField'
import { ErrorState } from '@/components/ui/error-state'
import { ArrowLeftIcon, CheckIcon, TrashIcon, XIcon } from '@/components/ui/icons'
import { Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { formatDate, toIndiaInput } from '@/lib/format'
import { formProblem } from '@/lib/formErrors'
import { showError } from '@/tickets/notices'

type Values = Required<RecordInput>
const NAMES = ['check_in', 'check_out', 'notes']
const WORDS = { check_in: 'check-in', check_out: 'check-out' } as const

function RecordForm({ record, add, day, onClose }: { record?: AttendanceRecord; add?: { user_id: number; date: string }; day: string; onClose: () => void }) {
  const create = useAddRecord()
  const edit = useEditRecord(record?.id ?? 0)
  const [problem, setProblem] = useState<string | null>(null)
  /** Changes waiting for a yes, because they blank a time. */
  const [clearing, setClearing] = useState<{ body: RecordInput; what: string } | null>(null)
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting, dirtyFields } } = useForm<Values>({
    // Office time, whatever the browser's own time zone is.
    defaultValues: {
      check_in: record?.check_in ? toIndiaInput(record.check_in) : '', check_out: record?.check_out ? toIndiaInput(record.check_out) : '',
      notes: record?.notes ?? '',
    },
  })
  const changed = Object.keys(dirtyFields) as (keyof Values)[]
  const save = async (body: RecordInput) => {
    setProblem(null)
    try {
      if (add) await create.mutateAsync({ ...add, ...body })
      else await edit.mutateAsync(body)
      toast.success(add ? 'Day added' : 'Day updated')
      onClose()
    } catch (error) {
      setClearing(null)
      if (isStatus(error, 409)) {
        showError(error as Error)
        onClose()
      } else setProblem(formProblem(error as Error, setError, NAMES))
    }
  }
  const send = handleSubmit(async (values) => {
    if (add) return save({ check_in: values.check_in, notes: values.notes, ...(values.check_out && { check_out: values.check_out }) })
    if (!changed.length) return onClose()
    const body: RecordInput = Object.fromEntries(changed.map((key) => [key, values[key]]))
    const blanked = (['check_in', 'check_out'] as const).filter((key) => body[key] === '')
    if (blanked.length) return setClearing({ body, what: blanked.map((key) => WORDS[key]).join(' and ') })
    return save(body)
  })
  return (
    // The form stays mounted behind the question, so going back keeps what was typed.
    <>
      {clearing && (
        <div className="grid gap-3">
          <Alert variant="danger">This removes the {clearing.what} time from the day. Pay and lateness are worked out again without it.</Alert>
          <div className="flex flex-wrap gap-2">
            <Button variant="destructive" loading={edit.isPending} onClick={() => void save(clearing.body)}><TrashIcon /> Clear and save</Button>
            <Button variant="outline" onClick={() => setClearing(null)}><ArrowLeftIcon /> Go back</Button>
          </div>
        </div>
      )}
      <form noValidate onSubmit={send} className="grid gap-3" hidden={!!clearing}>
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <Field label="Check-in" error={errors.check_in?.message}><DateTimeField control={control} name="check_in" clearLabel="Clear check-in" day={day} time="09:00" /></Field>
          <Field label="Check-out" error={errors.check_out?.message}><DateTimeField control={control} name="check_out" clearLabel="Clear check-out" day={day} time="18:00" /></Field>
        </div>
        <p className="-mt-1 text-xs text-muted-foreground">Office time (India).</p>
        <Field label={add ? 'Why are you adding this day?' : 'Notes'} error={errors.notes?.message}><Textarea {...register('notes')} rows={2} /></Field>
        {problem && <Alert variant="danger">{problem}</Alert>}
        <DialogFooter className="mt-1">
          <Button type="button" variant="outline" className="pointer-coarse:h-11" onClick={onClose}><XIcon /> Cancel</Button>
          <Button type="submit" loading={isSubmitting} className="pointer-coarse:h-11"><CheckIcon /> {add ? 'Add day' : 'Save changes'}</Button>
        </DialogFooter>
      </form>
    </>
  )
}

export interface DayTarget { userId: number; name: string; date: string; recordId?: number }

function Existing({ id, day, onClose }: { id: number; day: string; onClose: () => void }) {
  const found = useRecord(id)
  if (found.data) return <RecordForm record={found.data} day={day} onClose={onClose} />
  return found.isError
    ? <ErrorState title="Could not load this day" description={found.error.message}><Button onClick={() => void found.refetch()}>Try again</Button></ErrorState>
    : <div role="status" aria-label="Loading the day"><SkeletonText lines={4} /></div>
}

/** Fixes a punched day, or adds one nobody punched. Owners and admins. */
export function RecordDialog({ target, onClose }: { target: DayTarget; onClose: () => void }) {
  return (
    <Modal title={target.recordId ? 'Edit day' : 'Add day'} description={`${target.name}, ${formatDate(target.date)}`} onClose={onClose}>
      {target.recordId
        ? <Existing id={target.recordId} day={target.date} onClose={onClose} />
        : <RecordForm day={target.date} add={{ user_id: target.userId, date: target.date }} onClose={onClose} />}
    </Modal>
  )
}
