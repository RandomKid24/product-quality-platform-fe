import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { AttendanceRecord, MyAttendance } from '@/api/attendance'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { CheckIcon, LogOutIcon, SparkleIcon, XIcon } from '@/components/ui/icons'
import { ProgressRing } from '@/components/ui/progress-ring'
import { formatDate, formatMinutes, formatTime } from '@/lib/format'
import { officeTime } from './words'

const EARLY_WORDS = ['Sneaking out', 'Checking the clock twice', 'Weighing your options', 'Eyeing the door', 'Doing the maths']
const FULL_WORDS = ['Wrapping up', 'Parking the keyboard', 'Untangling today', 'Dimming the monitors', 'Saluting your chair']
const WORD_MS = 2200

/** One line that keeps changing while the person decides. Still for reduced motion, and not read out. */
function Musing({ words }: { words: string[] }) {
  const [at, setAt] = useState(0)
  useEffect(() => {
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => setAt((n) => n + 1), WORD_MS)
    return () => clearInterval(timer)
  }, [])
  return (
    <p aria-hidden="true" className="flex items-center justify-center gap-2 text-sm font-medium text-primary">
      <SparkleIcon className="size-4 motion-safe:animate-spin motion-safe:[animation-duration:3s]" />
      <span key={at} className="motion-safe:animate-pop">{words[at % words.length]}…</span>
    </p>
  )
}

/** The time on the office clock, moving on while the box is open. */
function useNow() {
  const [now, setNow] = useState(() => new Date().toISOString())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date().toISOString()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  )
}

/** Nothing is sent until "Check out" is pressed. Once the server has saved it, the same box shows what it saved. */
export function CheckOutDialog({ data, done, busy, onConfirm, onClose }: {
  data: MyAttendance
  /** The saved day, once checked out. */
  done: AttendanceRecord | null
  busy: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  const client = useQueryClient()
  // The hours on screen may be old: ask again as the box opens.
  useEffect(() => { void client.invalidateQueries({ queryKey: ['attendance'] }) }, [client])
  const now = useNow()
  const record = done ?? data.today
  if (!record?.check_in) return null

  const full = data.shift.worked_minutes_per_day
  const minutes = record.worked_minutes
  // While the day is open the server stops counting at a full day.
  const capped = !done && minutes >= full
  const isFull = minutes >= full
  const percent = full ? Math.min(100, Math.round((minutes / full) * 100)) : 0

  return (
    <Modal title={done ? 'You are checked out' : 'Check out for the day?'} description={formatDate(record.date)} onClose={onClose}>
      <div className="grid justify-items-center gap-3">
        <ProgressRing value={percent} size={148} stroke={10} aria-label="Part of a full day" className={isFull ? 'text-success' : undefined}>
          <span className="grid justify-items-center">
            <span className="text-2xl">{formatMinutes(minutes)}{capped && '+'}</span>
            <span className="text-xs font-normal text-muted-foreground">{done ? 'worked' : 'so far'}</span>
          </span>
        </ProgressRing>
        {done ? (
          <p className="text-center text-sm font-medium">{isFull ? 'A full day. Go be a person now.' : 'Saved. See you next time.'}</p>
        ) : (
          <Musing words={isFull ? FULL_WORDS : EARLY_WORDS} />
        )}
      </div>
      <dl className="divide-y rounded-lg border bg-muted px-3">
        <Row label="Checked in" value={officeTime(record.date, record.check_in)} />
        <Row label={done ? 'Checked out' : 'Checking out at'} value={officeTime(record.date, record.check_out ?? now)} />
        {!done && data.day_ends_at && <Row label="Full day at" value={formatTime(data.day_ends_at)} />}
        <Row label="Full day" value={formatMinutes(full)} />
      </dl>
      {!done && (
        <p className="text-xs text-muted-foreground">
          {capped ? 'The count stops at a full day until you check out. ' : !isFull ? 'This is less than a full day. ' : ''}
          You can only check out once. After that, a change needs a correction.
        </p>
      )}
      <DialogFooter>
        {done ? (
          <Button className="pointer-coarse:h-11" onClick={onClose}><CheckIcon /> Done</Button>
        ) : (
          <>
            <Button variant="outline" className="pointer-coarse:h-11" onClick={onClose}><XIcon /> Keep working</Button>
            <Button className="pointer-coarse:h-11" loading={busy} disabled={busy} onClick={onConfirm}>{!busy && <LogOutIcon />} Check out</Button>
          </>
        )}
      </DialogFooter>
    </Modal>
  )
}
