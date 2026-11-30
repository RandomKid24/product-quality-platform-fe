import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useTeamDay, useTeamWeek, type TeamDay, type TeamWeek } from '@/api/attendance'
import { listQuery } from '@/api/tickets'
import { AttendanceHeader, RecordBadges } from '@/attendance/parts'
import { RecordDialog, type DayTarget } from '@/attendance/RecordDialog'
import { WeeklyOffDialog } from '@/attendance/WeeklyOffDialog'
import { officeTimes, stateWord, weekdayOf } from '@/attendance/words'
import { DateBox } from '@/components/DateBox'
import { LoadingRows } from '@/components/list'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon, EditIcon, ListIcon, PlusIcon, SettingsIcon, UsersIcon } from '@/components/ui/icons'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { addDays, formatDate, formatMinutes, todayInIndia } from '@/lib/format'
import { cn } from '@/lib/utils'

const TONE: Record<string, 'success' | 'info' | 'danger' | 'outline'> = { clock: 'info', done: 'success', stale: 'danger', leave: 'info' }

function Day({ data, edit }: { data: TeamDay; edit: (target: DayTarget) => void }) {
  if (data.rows.length === 0) return <EmptyState icon={<UsersIcon />} title="No one on the team yet" />
  return (
    <ul aria-label="Team on this day" className="divide-y">
      {data.rows.map(({ person, role, state, record, net, progress }) => (
        <li key={person.id} aria-label={person.name} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
          <div className="grid min-w-0 flex-1 basis-56 gap-1">
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <Link to={`/attendance?user_id=${person.id}&month=${data.date.slice(0, 7)}`} className="font-medium [overflow-wrap:anywhere] hover:underline pointer-coarse:inline-block pointer-coarse:py-2">{person.name}</Link>
              <span className="text-xs text-muted-foreground">{role}</span>
              <Badge variant={TONE[state] ?? 'outline'}>{stateWord(state)}</Badge>
              {/* The state badge already says when there is no check-out. */}
              {record && <RecordBadges record={state === 'stale' ? { ...record, is_stale: false } : record} />}
            </p>
            {record && <p className="text-sm text-muted-foreground">{officeTimes(data.date, record.check_in, record.check_out)}{net && ` · ${net}`}</p>}
            {record && (
              <span aria-hidden className="h-1.5 max-w-xs overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(progress, 100)}%` }} />
              </span>
            )}
          </div>
          <Button variant="outline" size="sm" className="pointer-coarse:h-11" aria-label={`${record ? 'Edit' : 'Add'} ${person.name}'s day`}
            onClick={() => edit({ userId: person.id, name: person.name, date: data.date, recordId: record?.id })}>
            {record ? <><EditIcon /> Edit</> : <><PlusIcon /> Add</>}
          </Button>
        </li>
      ))}
    </ul>
  )
}

function Week({ data, edit }: { data: TeamWeek; edit: (target: DayTarget) => void }) {
  const today = todayInIndia()
  if (data.rows.length === 0) return <EmptyState icon={<UsersIcon />} title="No one on the team yet" />
  return (
    // The table scrolls inside its card on a phone; the page does not.
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Person</TableHead>
          {data.days.map((day) => <TableHead key={day.date} className={cn('text-center', day.off && 'opacity-60')}>{weekdayOf(day.date)} {Number(day.date.slice(8))}</TableHead>)}
          <TableHead className="text-right">Total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.rows.map((row) => (
          <TableRow key={row.person.id}>
            <TableCell className="font-medium whitespace-nowrap">{row.person.name}</TableCell>
            {row.days.map((cell) => {
              const text = cell.minutes > 0 ? formatMinutes(cell.minutes) : cell.state === 'holiday' && cell.holiday ? cell.holiday : stateWord(cell.state)
              const late = !!cell.late_band && cell.late_band !== 'on_time'
              return (
                <TableCell key={cell.date} className="px-1 text-center">
                  {cell.date > today ? <span className="text-xs text-muted-foreground">{text}</span> : (
                    <button type="button" aria-label={`${row.person.name}, ${formatDate(cell.date)}: ${text}${late ? ', late' : ''}`}
                      onClick={() => edit({ userId: row.person.id, name: row.person.name, date: cell.date, recordId: cell.record?.id })}
                      className={cn('min-h-11 w-full min-w-16 rounded-md px-1 text-xs tabular-nums hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none', !cell.record && 'text-muted-foreground')}>
                      {text}{late && <span className="block text-destructive">Late</span>}
                    </button>
                  )}
                </TableCell>
              )
            })}
            <TableCell className="text-right text-xs whitespace-nowrap tabular-nums">
              {formatMinutes(row.total_minutes)}
              <span className="block text-muted-foreground">{row.late_days} late, {row.leave_days} leave</span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function AttendanceTeam() {
  const [params, setParams] = useSearchParams()
  const week = params.get('view') === 'week'
  const query = listQuery(params, ['date'])
  const day = useTeamDay(query)
  // The week view still reads the day: it carries the weekly off days.
  const weekly = useTeamWeek(query, week)
  const shown = week ? weekly : day
  const [target, setTarget] = useState<DayTarget | null>(null)
  const [settingOff, setSettingOff] = useState(false)
  const today = todayInIndia()
  const date = params.get('date') ?? today
  const set = (changes: Record<string, string>) => setParams((now) => {
    const next = new URLSearchParams(now)
    for (const [key, value] of Object.entries(changes)) if (value) next.set(key, value); else next.delete(key)
    return next
  })
  const step = week ? 7 : 1
  const error = shown.error

  return (
    <div>
      <AttendanceHeader />
      {error && !shown.data ? (
        <ErrorState title="Could not load the team" description={error.message}><Button onClick={() => void shown.refetch()}>Try again</Button></ErrorState>
      ) : (
        <div className="grid gap-3">
          <div className="flex flex-wrap items-end gap-2">
            <DateBox label={week ? 'Week of' : 'Day'} value={date} onDone={(value) => set({ date: value })} />
            <Button variant="outline" size="icon" className="pointer-coarse:size-11" aria-label={week ? 'Previous week' : 'Previous day'} onClick={() => set({ date: addDays(date, -step) })}><ChevronLeftIcon /></Button>
            <Button variant="outline" size="icon" className="pointer-coarse:size-11" aria-label={week ? 'Next week' : 'Next day'} disabled={addDays(date, step) > today} onClick={() => set({ date: addDays(date, step) })}><ChevronRightIcon /></Button>
            <Button variant="outline" className="pointer-coarse:h-11" onClick={() => set({ view: week ? '' : 'week' })}>{week ? <><ListIcon /> Day view</> : <><CalendarIcon /> Week view</>}</Button>
            {day.data && <Button variant="ghost" className="pointer-coarse:h-11" onClick={() => setSettingOff(true)}><SettingsIcon /> Weekly off days</Button>}
          </div>
          {!week && day.data && (
            <p className="text-sm text-muted-foreground">{formatDate(day.data.date)}{day.data.holiday ? `, holiday: ${day.data.holiday}` : day.data.is_off_day ? ', weekly off' : ''}</p>
          )}
          <div className={cn(glass, 'overflow-hidden', shown.isPlaceholderData && 'opacity-60')}>
            {week
              ? weekly.data ? <Week data={weekly.data} edit={setTarget} /> : <LoadingRows label="Loading the week" />
              : day.data ? <Day data={day.data} edit={setTarget} /> : <LoadingRows label="Loading the day" />}
          </div>
        </div>
      )}
      {target && <RecordDialog target={target} onClose={() => setTarget(null)} />}
      {settingOff && day.data && <WeeklyOffDialog days={day.data.shift.weekly_off_days} onClose={() => setSettingOff(false)} />}
    </div>
  )
}
