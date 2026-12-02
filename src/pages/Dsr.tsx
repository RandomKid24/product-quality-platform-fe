import { PageHeader } from '@/components/ui/app-shell'
import { useState } from 'react'
import { Link } from 'react-router'
import { useAddEntry, useDeleteEntry, useEditEntry, useSheet, type Entry, type Sheet, type Who } from '@/api/dsr'
import { listQuery } from '@/api/tickets'
import { DateBox } from '@/components/DateBox'
import { LoadingRows } from '@/components/list'
import { SubNav } from '@/components/SubNav'
import { Alert } from '@/components/ui/alert'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, ClipboardListIcon, EditIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { CopySummary } from '@/dsr/CopySummary'
import { EntryForm } from '@/dsr/EntryForm'
import { EntryList } from '@/dsr/EntryList'
import { DSR_LINKS } from '@/dsr/links'
import { Suggestions } from '@/dsr/Suggestions'
import { BLANK, inputOf, valuesOf } from '@/dsr/values'
import { Meter } from '@/home/parts'
import { addDays, formatDate, todayInIndia } from '@/lib/format'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { showError } from '@/tickets/notices'

const ACTION = 'bg-card pointer-coarse:h-11'

function EditDialog({ entry, onClose }: { entry: Entry; onClose: () => void }) {
  const edit = useEditEntry(entry.id)
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit entry</DialogTitle>
          <DialogDescription>{entry.user.name}, {formatDate(entry.date)}</DialogDescription>
        </DialogHeader>
        <EntryForm
          defaults={valuesOf(entry)}
          current={entry.product}
          submit={<><CheckIcon /> Save</>}
          onSave={async (values, changed) => {
            if (changed.length) {
              const all = inputOf(values)
              await edit.mutateAsync(Object.fromEntries(changed.map((key) => [key, all[key]])))
              toast.success('Entry saved')
            }
            onClose()
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function Today({ work }: { work: NonNullable<Sheet['today_work']> }) {
  return (
    <section aria-labelledby="today-work" className={cn(glass, 'grid gap-2 p-4')}>
      <h2 id="today-work" className="text-base font-semibold">Logged today</h2>
      <p className="text-sm">{work.logged} of {work.basis} {work.basis_word}</p>
      <Meter percent={work.percent} />
      <p className="text-xs text-muted-foreground">{work.left} left to log.{work.on_clock && ' Still punched in.'}{work.no_punch && ' No punch today, so this uses a full working day.'}</p>
    </section>
  )
}

function Day({ sheet, who, query, busy }: { sheet: Sheet; who: Who; query: string; busy: boolean }) {
  const add = useAddEntry()
  const remove = useDeleteEntry()
  const [editing, setEditing] = useState<Entry | null>(null)
  const [deleting, setDeleting] = useState<Entry | null>(null)
  const today = sheet.date === todayInIndia()
  const target: Who = { ...(who.user_id ? { user_id: who.user_id } : {}), date: sheet.date }
  return (
    <div aria-busy={busy} className={cn('grid gap-3 transition-opacity', busy && 'opacity-60')}>
      {sheet.today_work && <Today work={sheet.today_work} />}
      {!sheet.can_edit && sheet.locked_reason && <Alert>{sheet.locked_reason}</Alert>}
      {sheet.can_edit && (
        <>
          <Suggestions query={query} who={target} today={today} />
          <section aria-labelledby="add-entry" className={cn(glass, 'grid gap-3 p-4')}>
            <h2 id="add-entry" className="text-base font-semibold">What did you work on?</h2>
            <EntryForm key={`${sheet.person.id}-${sheet.date}`} defaults={BLANK} clear submit={<><PlusIcon /> Add entry</>}
              onSave={async (values) => {
                await add.mutateAsync({ ...inputOf(values), ...target })
                toast.success('Entry added')
              }} />
          </section>
        </>
      )}
      <section aria-labelledby="entries" className={cn(glass, 'overflow-hidden')}>
        <div className="flex flex-wrap items-baseline justify-between gap-2 p-4 pb-0">
          <h2 id="entries" className="text-base font-semibold">Logged entries</h2>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground tabular-nums">Total {sheet.total_hours} h</p>
            <CopySummary text={sheet.summary_text} />
          </div>
        </div>
        {sheet.entries.length === 0 ? (
          <EmptyState icon={<ClipboardListIcon />} title="Nothing logged" description={sheet.can_edit ? 'Use the form above to add what you worked on.' : 'There are no entries for this day.'} />
        ) : (
          <EntryList entries={sheet.entries} actions={(e) => e.can_edit && (
            <div className="flex w-full justify-end gap-2 sm:w-auto">
              <Button variant="outline" size="sm" className={ACTION} onClick={() => setEditing(e)}><EditIcon /> Edit</Button>
              <Button variant="outline" size="sm" className={ACTION} disabled={remove.isPending} onClick={() => setDeleting(e)}><TrashIcon /> Delete</Button>
            </div>
          )} />
        )}
      </section>
      {editing && <EditDialog entry={editing} onClose={() => setEditing(null)} />}
      <AlertDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this entry?"
        description={deleting ? `"${deleting.task_name}", ${deleting.hours_spent} h` : undefined}
        confirmLabel="Delete"
        destructive
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => toast.success('Entry deleted'), onError: showError })}
      />
    </div>
  )
}

export function Dsr() {
  const { params, change } = useListFilters([])
  const query = listQuery(params, ['date', 'user_id'])
  const sheet = useSheet(query)
  const data = sheet.data
  const day = params.get('date') || data?.date || todayInIndia()
  const userId = Number(params.get('user_id')) || undefined
  const goTo = (date: string) => change({ date: date === todayInIndia() ? '' : date })

  return (
    <div>
      <PageHeader title="Daily status report" className="mb-3" />
      <SubNav label="DSR pages" links={DSR_LINKS} />
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <Button variant="outline" size="icon" className={cn(ACTION, 'pointer-coarse:w-11')} aria-label="Previous day" onClick={() => goTo(addDays(day, -1))}><ChevronLeftIcon /></Button>
        <DateBox label="Day" value={day} onDone={goTo} />
        <Button variant="outline" size="icon" className={cn(ACTION, 'pointer-coarse:w-11')} aria-label="Next day" onClick={() => goTo(addDays(day, 1))}><ChevronRightIcon /></Button>
        {day !== todayInIndia() && <Button variant="ghost" className="pointer-coarse:h-11" onClick={() => goTo(todayInIndia())}>Today</Button>}
        {data && data.team.length > 0 && (
          <label className="grid gap-1 sm:ml-auto">
            <span className="text-xs text-muted-foreground">Person</span>
            <Select value={String(data.person.id)} onValueChange={(id) => change({ user_id: id })}>
              <SelectTrigger aria-label="Person" className={cn(ACTION, 'w-48')}><SelectValue /></SelectTrigger>
              <SelectContent>{data.team.map((t) => <SelectItem key={t.person.id} value={String(t.person.id)}>{t.person.name}</SelectItem>)}</SelectContent>
            </Select>
          </label>
        )}
      </div>
      {data && <p aria-live="polite" className="mb-3 text-sm text-muted-foreground">{data.person.name}, {formatDate(data.date)}</p>}
      {sheet.isError ? (
        <ErrorState title="Could not load this day" description={sheet.error.message}><Button onClick={() => void sheet.refetch()}>Try again</Button></ErrorState>
      ) : !data ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading entries" /></div>
      ) : (
        <>
          <Day sheet={data} who={{ user_id: userId }} query={query} busy={sheet.isPlaceholderData} />
          {data.team.length > 0 && (
            <section aria-labelledby="team-day" className={cn(glass, 'mt-3 overflow-hidden')}>
              <h2 id="team-day" className="p-4 pb-0 text-base font-semibold">Team on {formatDate(data.date)}</h2>
              <ul className="divide-y">
                {data.team.map((t) => (
                  <li key={t.person.id} className="flex flex-wrap justify-between gap-x-3 px-4 py-2 text-sm">
                    <Link to={{ search: `?${new URLSearchParams({ ...(params.get('date') ? { date: data.date } : {}), user_id: String(t.person.id) })}` }} className="font-medium [overflow-wrap:anywhere] hover:underline pointer-coarse:py-2">{t.person.name}</Link>
                    <span className="text-muted-foreground tabular-nums pointer-coarse:py-2">{t.total_hours} h · {t.completed} of {t.entries} done</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
