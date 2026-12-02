import { useState } from 'react'
import { useDeleteReminder, useEditReminder, useReminders, type Reminder } from '@/api/reminders'
import { useSession } from '@/api/session'
import { LoadingRows } from '@/components/list'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { PageHeader } from '@/components/ui/app-shell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { AlarmClockIcon, EditIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { showError } from '@/tickets/notices'
import { ReminderForm } from '@/reminders/ReminderForm'
import { when } from '@/reminders/words'

function Row({ reminder, me, onEdit }: { reminder: Reminder; me: number; onEdit: () => void }) {
  const toggle = useEditReminder(reminder.id)
  const remove = useDeleteReminder(reminder.id)
  const [asking, setAsking] = useState(false)
  const others = reminder.recipients.filter((p) => p.id !== me)
  const mine = reminder.created_by.id === me
  // The switch shows the asked-for state only while saving, so a failure puts it back.
  const on = toggle.isPending ? toggle.variables?.active ?? reminder.active : reminder.active
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
      <div className="grid min-w-0 flex-1 basis-60 gap-1">
        <p className={cn('text-sm font-semibold [overflow-wrap:anywhere]', !on && 'text-muted-foreground')}>{reminder.title}</p>
        <p className="text-xs text-muted-foreground">{when(reminder)}</p>
        {reminder.note && <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{reminder.note}</p>}
        <p className="flex flex-wrap gap-1 pt-1">
          {!mine && <Badge variant="outline">From {reminder.created_by.name}</Badge>}
          {others.length > 0 && <Badge variant="outline">{others.length === 1 ? `Also ${others[0]!.name}` : `${others.length} others`}</Badge>}
        </p>
      </div>
      {reminder.can_edit && (
        <Switch aria-label={`${reminder.title} is on`} checked={on} disabled={toggle.isPending}
          onCheckedChange={(active) => toggle.mutate({ active }, { onError: showError })} />
      )}
      <div className="flex gap-1">
        {reminder.can_edit && <Button variant="ghost" size="icon" aria-label={`Edit ${reminder.title}`} onClick={onEdit}><EditIcon /></Button>}
        <Button variant="ghost" size="icon" aria-label={`${reminder.can_edit ? 'Delete' : 'Leave'} ${reminder.title}`} disabled={remove.isPending} onClick={() => setAsking(true)}><TrashIcon /></Button>
      </div>
      <AlertDialog open={asking} onOpenChange={setAsking} destructive
        title={reminder.can_edit ? 'Delete this reminder?' : 'Stop getting this reminder?'}
        description={reminder.can_edit ? `"${reminder.title}" stops for everyone on it.` : `"${reminder.title}" stays for the others.`}
        confirmLabel={reminder.can_edit ? 'Delete' : 'Leave'}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => toast.success(reminder.can_edit ? 'Reminder deleted' : 'You left the reminder'), onError: showError })} />
    </li>
  )
}

export function Reminders() {
  const list = useReminders()
  const me = useSession().data?.user.id ?? 0
  const [form, setForm] = useState<Reminder | 'new' | null>(null)
  const data = list.data
  return (
    <div>
      <PageHeader title="Reminders" description="Repeating nudges for you, or for people you add. They arrive in notifications."
        actions={<Button onClick={() => setForm('new')}><PlusIcon /> New reminder</Button>} className="mb-4" />
      {list.isError ? (
        <ErrorState title="Could not load reminders" description={list.error.message}><Button onClick={() => void list.refetch()}>Try again</Button></ErrorState>
      ) : !data ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading reminders" /></div>
      ) : data.reminders.length === 0 ? (
        <div className={glass}>
          <EmptyState icon={<AlarmClockIcon />} title="No reminders yet" description="Add one that repeats every day, week or month."
            action={<Button onClick={() => setForm('new')}><PlusIcon /> New reminder</Button>} />
        </div>
      ) : (
        <ul className={cn(glass, 'divide-y overflow-hidden')} aria-label="Reminders">
          {data.reminders.map((r) => <Row key={r.id} reminder={r} me={me} onEdit={() => setForm(r)} />)}
        </ul>
      )}
      {form && data && <ReminderForm reminder={form === 'new' ? undefined : form} people={data.people} me={me} onClose={() => setForm(null)} />}
    </div>
  )
}
