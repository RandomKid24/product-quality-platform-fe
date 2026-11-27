import { useState } from 'react'
import { useWeeklyOff } from '@/api/attendance'
import { CheckRow } from '@/components/CheckRow'
import { Modal } from '@/components/Modal'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { CheckIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/toast'
import { WEEKDAYS } from './words'

export function WeeklyOffDialog({ days, onClose }: { days: number[]; onClose: () => void }) {
  const save = useWeeklyOff()
  const [picked, setPicked] = useState(days)
  const problem = save.error && (save.error as { fields?: Record<string, string[]> }).fields?.days?.join(' ')
  return (
    <Modal title="Weekly off days" description="Work on these days is never late or absent. Leave and pay count working days without them." onClose={onClose}>
      <form className="grid gap-3" onSubmit={(e) => {
        e.preventDefault()
        save.mutate([...picked].sort((a, b) => a - b), { onSuccess: (saved) => { toast.success(`Weekly off: ${saved.label}`); onClose() } })
      }}>
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="sr-only">Days off every week</legend>
          {WEEKDAYS.map((name, day) => (
            <CheckRow key={name} label={name} checked={picked.includes(day)}
              onChange={(on) => setPicked((now) => (on ? [...now, day] : now.filter((d) => d !== day)))} />
          ))}
        </fieldset>
        {save.error && <Alert variant="danger">{problem || save.error.message}</Alert>}
        <Button type="submit" loading={save.isPending} className="justify-self-start"><CheckIcon /> Save</Button>
      </form>
    </Modal>
  )
}
