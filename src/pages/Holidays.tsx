import { useState } from 'react'
import { useAddHoliday, useDeleteHoliday, useHolidays, type Holiday } from '@/api/payroll'
import { weekdayList, weekdayOf } from '@/attendance/words'
import { LoadingRows } from '@/components/list'
import { Alert } from '@/components/ui/alert'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CalendarIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { PayrollHeader } from '@/payroll/parts'
import { showError } from '@/tickets/notices'

function AddHoliday() {
  const add = useAddHoliday()
  const [date, setDate] = useState('')
  const [name, setName] = useState('')
  const fields = (add.error as { fields?: Record<string, string[]> } | null)?.fields
  const rest = add.error && (!fields || fields.__all__ || !(fields.date || fields.name))
  return (
    <form noValidate aria-label="Add a holiday" className={cn(glass, 'grid items-start gap-3 p-4 sm:grid-cols-[auto_1fr_auto]')} onSubmit={(e) => {
      e.preventDefault()
      add.mutate({ date, name: name.trim() }, { onSuccess: () => { toast.success('Holiday added'); setDate(''); setName('') } })
    }}>
      <Field label="Date" error={fields?.date?.join(' ')}><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      <Field label="Name" error={fields?.name?.join(' ')}><Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" /></Field>
      <Button type="submit" className="justify-self-start sm:mt-6" loading={add.isPending}><PlusIcon /> Add holiday</Button>
      {rest && <div className="sm:col-span-3"><Alert variant="danger">{add.error?.message}</Alert></div>}
    </form>
  )
}

export function Holidays() {
  const holidays = useHolidays()
  const remove = useDeleteHoliday()
  const [asked, setAsked] = useState<Holiday | null>(null)
  const data = holidays.data
  return (
    <div className="mx-auto max-w-3xl">
      <PayrollHeader />
      {!data ? (
        holidays.isError
          ? <ErrorState title="Could not load holidays" description={holidays.error.message}><Button onClick={() => void holidays.refetch()}>Try again</Button></ErrorState>
          : <LoadingRows label="Loading holidays" />
      ) : (
        <div className="grid gap-3">
          <p className="text-sm text-muted-foreground">Weekly off: {weekdayList(data.weekly_off_days)}. Holidays are not working days for pay or leave.</p>
          <AddHoliday />
          <div className={cn(glass, 'overflow-hidden')}>
            {data.results.length === 0 ? <EmptyState icon={<CalendarIcon />} title="No holidays yet" /> : (
              <ul aria-label="Holidays" className="divide-y">
                {data.results.map((holiday) => (
                  <li key={holiday.id} className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="font-medium [overflow-wrap:anywhere]">{holiday.name}</p>
                      <p className="text-xs text-muted-foreground">{weekdayOf(holiday.date)}, {formatDate(holiday.date)}</p>
                    </div>
                    <Button variant="ghost" size="icon" className="pointer-coarse:size-11" aria-label={`Remove ${holiday.name}`} disabled={remove.isPending} onClick={() => setAsked(holiday)}><TrashIcon /></Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      <AlertDialog open={!!asked} onOpenChange={(open) => !open && setAsked(null)} destructive title="Remove this holiday?" confirmLabel="Remove"
        description={asked ? `${asked.name}, ${formatDate(asked.date)}. It becomes a working day again.` : ''}
        onConfirm={() => asked && remove.mutate(asked.id, { onSuccess: () => toast.success('Holiday removed'), onError: showError })} />
    </div>
  )
}
