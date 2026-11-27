import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { timesheetCsvUrl, useMonthGrid, useTimesheet } from '@/api/attendance'
import { listQuery } from '@/api/tickets'
import { AttendanceHeader, RecordBadges } from '@/attendance/parts'
import { RecordDialog, type DayTarget } from '@/attendance/RecordDialog'
import { officeTimes, weekdayOf } from '@/attendance/words'
import { DateBox } from '@/components/DateBox'
import { LoadingRows } from '@/components/list'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { ChevronLeftIcon, DownloadIcon, EditIcon, PlusIcon, UsersIcon } from '@/components/ui/icons'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate, formatMinutes, todayInIndia } from '@/lib/format'
import { cn } from '@/lib/utils'

function useMonthParam(shown: string | undefined) {
  const [params, setParams] = useSearchParams()
  return {
    query: listQuery(params, ['month']),
    month: params.get('month') ?? shown ?? todayInIndia().slice(0, 7),
    setMonth: (month: string) => setParams({ month }),
  }
}

export function Timesheet() {
  const [params] = useSearchParams()
  const query = listQuery(params, ['month'])
  const sheet = useTimesheet(query)
  const data = sheet.data
  const { month, setMonth } = useMonthParam(data?.month)
  return (
    <div className="mx-auto max-w-5xl">
      <AttendanceHeader />
      {!data ? (
        sheet.isError
          ? <ErrorState title="Could not load the timesheet" description={sheet.error.message}><Button onClick={() => void sheet.refetch()}>Try again</Button></ErrorState>
          : <LoadingRows label="Loading the timesheet" />
      ) : (
        <div className="grid gap-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <DateBox type="month" label="Month" value={month} onDone={setMonth} />
            <Button asChild variant="outline" className="pointer-coarse:h-11"><a href={timesheetCsvUrl(query)} download><DownloadIcon /> Download CSV</a></Button>
          </div>
          <div className={cn(glass, 'overflow-hidden', sheet.isPlaceholderData && 'opacity-60')}>
            {data.rows.length === 0 ? <EmptyState icon={<UsersIcon />} title="No one on the team yet" /> : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Person</TableHead>
                    {['Present', 'Absent', 'Leave', 'Late', 'No check-out', 'Hours', 'A day'].map((name) => <TableHead key={name} className="text-right">{name}</TableHead>)}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.rows.map((row) => (
                    <TableRow key={row.person.id}>
                      <TableCell className="whitespace-nowrap"><Link to={`/attendance/timesheet/${row.person.id}?month=${data.month}`} className="font-medium underline-offset-4 hover:underline">{row.person.name}</Link></TableCell>
                      {[row.present_days, row.absent_days, row.leave_days, row.late_days, row.open_days, row.total, row.average].map((value, i) => (
                        <TableCell key={i} className="text-right whitespace-nowrap tabular-nums">{value}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow><TableCell colSpan={6}>Total hours</TableCell><TableCell className="text-right tabular-nums">{data.total}</TableCell><TableCell /></TableRow>
                </TableFooter>
              </Table>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function TimesheetPerson() {
  const userId = Number(useParams().userId)
  const [params] = useSearchParams()
  const grid = useMonthGrid(userId, listQuery(params, ['month']))
  const data = grid.data
  const { month, setMonth } = useMonthParam(data?.month)
  const [target, setTarget] = useState<DayTarget | null>(null)
  return (
    <div className="mx-auto max-w-3xl">
      <AttendanceHeader />
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to={`/attendance/timesheet?month=${month}`}><ChevronLeftIcon /> Timesheet</Link></Button>
      {!data ? (
        grid.isError
          ? <ErrorState title="Could not load this timesheet" description={grid.error.message}><Button onClick={() => void grid.refetch()}>Try again</Button></ErrorState>
          : <LoadingRows label="Loading the timesheet" />
      ) : (
        <div className="grid gap-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-lg font-semibold">{data.person.name}</h2>
            <DateBox type="month" label="Month" value={month} onDone={setMonth} />
          </div>
          <p className="text-sm">{data.present_days} present, {data.absent_days} absent, {data.leave_days} on leave, {data.late_days} late, {data.open_days} with no check-out. {data.total} worked.</p>
          <ul aria-label="Days of the month" className={cn(glass, 'divide-y', grid.isPlaceholderData && 'opacity-60')}>
            {data.days.map((day) => (
              <li key={day.date} aria-label={formatDate(day.date)} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div className="grid min-w-0 gap-1">
                  <p className={cn('flex flex-wrap items-center gap-2 text-sm font-medium', (day.is_off || day.is_future) && !day.record && 'text-muted-foreground')}>
                    {weekdayOf(day.date)}, {formatDate(day.date)}
                    {day.holiday ? <Badge variant="outline">Holiday: {day.holiday}</Badge> : day.is_off && <Badge variant="outline">Weekly off</Badge>}
                    {day.on_leave && <Badge variant="info">On leave</Badge>}
                    {day.record && <RecordBadges record={day.record} />}
                  </p>
                  {day.record
                    ? <p className="text-sm text-muted-foreground">{officeTimes(day.date, day.record.check_in, day.record.check_out)} · {formatMinutes(day.net_minutes)}</p>
                    : !day.is_future && !day.is_off && !day.on_leave && <p className="text-sm text-muted-foreground">{day.is_today ? 'Not punched in yet' : 'No punch'}</p>}
                </div>
                {!day.is_future && (
                  <Button variant="ghost" size="sm" className="pointer-coarse:h-11" aria-label={`${day.record ? 'Edit' : 'Add'} ${formatDate(day.date)}`}
                    onClick={() => setTarget({ userId: data.person.id, name: data.person.name, date: day.date, recordId: day.record?.id })}>
                    {day.record ? <><EditIcon /> Edit</> : <><PlusIcon /> Add</>}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {target && <RecordDialog target={target} onClose={() => setTarget(null)} />}
    </div>
  )
}
