import { TimeField } from '@/components/TimeField'
import { DateField } from '@/components/DateInput'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { isStatus } from '@/api/client'
import { useAskCorrection, useDecideCorrection, type Correction } from '@/api/attendance'
import { CheckRow } from '@/components/CheckRow'
import { Modal } from '@/components/Modal'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { CheckIcon, SendIcon, XIcon } from '@/components/ui/icons'
import { Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { formatDate } from '@/lib/format'
import { formProblem } from '@/lib/formErrors'
import { showError } from '@/tickets/notices'
import { officeTimes } from './words'

const schema = z.object({
  date: z.string().min(1, 'Pick a date.'), check_in: z.string(), check_out: z.string(), out_next_day: z.boolean(),
  reason: z.string().trim().min(1, 'Say why the times are wrong.'),
})
type Values = z.infer<typeof schema>

/** Asks for new times on one of your days. The server decides what is allowed and says why not. */
export function AskDialog({ date, reason = '', onClose }: { date: string; reason?: string; onClose: () => void }) {
  const ask = useAskCorrection()
  const [problem, setProblem] = useState<string | null>(null)
  const { register, control, handleSubmit, setError, setValue, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema), defaultValues: { date, check_in: '', check_out: '', out_next_day: false, reason },
  })
  const nextDay = useWatch({ control, name: 'out_next_day' })
  const send = handleSubmit(async (values) => {
    setProblem(null)
    try {
      await ask.mutateAsync(values)
      toast.success('Correction requested')
      onClose()
    } catch (error) {
      setProblem(formProblem(error as Error, setError, Object.keys(schema.shape)))
    }
  })
  return (
    <Modal title="Ask for a correction" description="Fill in only the times that are wrong. Nothing changes until an owner or admin approves." onClose={onClose}>
      <form noValidate onSubmit={send} className="grid gap-3">
        <Field label="Day" error={errors.date?.message}><DateField control={control} name="date" /></Field>
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <TimeField control={control} name="check_in" label="Check-in" error={errors.check_in?.message} start="09:00" />
          <TimeField control={control} name="check_out" label="Check-out" error={errors.check_out?.message} start="18:00" />
        </div>
        <CheckRow label="Check-out was after midnight, on the next day" checked={nextDay} onChange={(on) => setValue('out_next_day', on)} />
        <Field label="Reason" error={errors.reason?.message}><Textarea {...register('reason')} rows={2} /></Field>
        {problem && <Alert variant="danger">{problem}</Alert>}
        <Button type="submit" loading={isSubmitting} className="justify-self-start"><SendIcon /> Send request</Button>
      </form>
    </Modal>
  )
}

export function DecideDialog({ item, verdict, onClose }: { item: Correction; verdict: 'approve' | 'reject'; onClose: () => void }) {
  const decide = useDecideCorrection()
  const [note, setNote] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const approving = verdict === 'approve'
  return (
    <Modal title={approving ? 'Approve correction' : 'Reject correction'} onClose={onClose}
      description={`${item.user.name}, ${formatDate(item.date)}: ${officeTimes(item.date, item.requested_check_in, item.requested_check_out)}`}>
      <form className="grid gap-3" onSubmit={(e) => {
        e.preventDefault()
        setProblem(null)
        decide.mutate({ id: item.id, verdict, note: note.trim() }, {
          onSuccess: () => {
            toast.success(approving ? 'Correction approved' : 'Correction rejected')
            onClose()
          },
          onError: (error) => {
            if (!isStatus(error, 409)) return setProblem(error.message)
            // Already decided: the list reloads, so there is nothing left to decide.
            showError(error)
            onClose()
          },
        })
      }}>
        <Field label="Note (optional)"><Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} /></Field>
        {problem && <Alert variant="danger">{problem}</Alert>}
        <Button type="submit" variant={approving ? 'primary' : 'destructive'} loading={decide.isPending} className="justify-self-start">
          {approving ? <CheckIcon /> : <XIcon />} {approving ? 'Approve' : 'Reject'}
        </Button>
      </form>
    </Modal>
  )
}
