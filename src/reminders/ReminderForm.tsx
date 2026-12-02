import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { useAddReminder, useEditReminder, type Frequency, type Person, type Reminder } from '@/api/reminders'
import { CheckRow } from '@/components/CheckRow'
import { Modal } from '@/components/Modal'
import { SelectField } from '@/components/SelectField'
import { TimeField } from '@/components/TimeField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { SaveIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { formProblem } from '@/lib/formErrors'
import { DAYS, FREQUENCIES } from './words'

const schema = z.object({
  title: z.string().trim().min(1, 'Say what to remind about.').max(120, 'Use 120 characters or fewer.'),
  note: z.string().trim().max(255, 'Use 255 characters or fewer.'),
  frequency: z.string(),
  weekday: z.string(),
  day_of_month: z.string(),
  time: z.string().min(1, 'Pick a time.'),
})
type Values = z.infer<typeof schema>

const WEEKDAYS = DAYS.map((label, i) => ({ value: String(i), label }))
const MONTH_DAYS = Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: i === 30 ? '31 (or the last day)' : String(i + 1) }))

/** Makes or changes a reminder. People are checked by name; you are always on your own reminders unless you take yourself off. */
export function ReminderForm({ reminder, people, me, onClose }: { reminder?: Reminder; people: Person[]; me: number; onClose: () => void }) {
  const add = useAddReminder()
  const edit = useEditReminder(reminder?.id ?? 0)
  const [who, setWho] = useState<number[]>(reminder ? reminder.recipients.map((p) => p.id) : [me])
  const [problem, setProblem] = useState<string | null>(null)
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: reminder?.title ?? '', note: reminder?.note ?? '', frequency: reminder?.frequency ?? 'daily',
      weekday: String(reminder?.weekday ?? 0), day_of_month: String(reminder?.day_of_month ?? 1), time: reminder?.time ?? '09:00',
    },
  })
  const frequency = useWatch({ control, name: 'frequency' }) as Frequency
  const send = handleSubmit(async (v) => {
    setProblem(null)
    if (who.length === 0) return setProblem('Pick at least one person.')
    const body = {
      title: v.title, note: v.note, frequency: v.frequency as Frequency, time: v.time, active: reminder?.active ?? true, recipient_ids: who,
      weekday: v.frequency === 'weekly' ? Number(v.weekday) : null, day_of_month: v.frequency === 'monthly' ? Number(v.day_of_month) : null,
    }
    try {
      await (reminder ? edit.mutateAsync(body) : add.mutateAsync(body))
      toast.success(reminder ? 'Reminder saved' : 'Reminder added')
      onClose()
    } catch (error) {
      setProblem(formProblem(error as Error, setError, Object.keys(schema.shape)))
    }
  })
  return (
    <Modal title={reminder ? 'Edit reminder' : 'New reminder'} description="Everyone you pick gets it in their notifications." onClose={onClose}>
      <form noValidate onSubmit={send} className="grid gap-4">
        <Field label="Remind about" error={errors.title?.message}><Input {...register('title')} maxLength={120} autoComplete="off" className="bg-card" /></Field>
        <Field label="Note (optional)" error={errors.note?.message}><Input {...register('note')} maxLength={255} autoComplete="off" className="bg-card" /></Field>
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <SelectField control={control} name="frequency" label="How often" options={FREQUENCIES} />
          {frequency === 'weekly' && <SelectField control={control} name="weekday" label="On" options={WEEKDAYS} />}
          {frequency === 'monthly' && <SelectField control={control} name="day_of_month" label="On day" options={MONTH_DAYS} />}
        </div>
        <TimeField control={control} name="time" label="At" error={errors.time?.message} start="09:00" />
        {people.length > 1 && (
          <fieldset className="grid gap-1">
            <legend className="mb-1 text-[13px] font-medium">Who gets it</legend>
            <div className="grid max-h-40 gap-0.5 overflow-y-auto rounded-lg border bg-card p-2">
              {people.map((p) => (
                <CheckRow key={p.id} label={p.id === me ? `${p.name} (you)` : p.name} checked={who.includes(p.id)}
                  onChange={(on) => setWho((list) => (on ? [...list, p.id] : list.filter((id) => id !== p.id)))} />
              ))}
            </div>
          </fieldset>
        )}
        {problem && <Alert variant="danger">{problem}</Alert>}
        <Button type="submit" loading={isSubmitting} className="justify-self-start"><SaveIcon /> Save reminder</Button>
      </form>
    </Modal>
  )
}
