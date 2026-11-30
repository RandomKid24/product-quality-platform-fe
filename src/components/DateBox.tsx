import { useId } from 'react'
import { DateInput } from '@/components/DateInput'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { todayInIndia } from '@/lib/format'

const MONTH = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const BACK = 36
const AHEAD = 12

/** "2026-11" and the months around it, newest first. The chosen one is always in the list. */
function months(chosen: string) {
  const [year, month] = todayInIndia().split('-').map(Number) as [number, number]
  const list = Array.from({ length: BACK + AHEAD + 1 }, (_, i) => new Date(Date.UTC(year, month - 1 + AHEAD - i, 1)).toISOString().slice(0, 7))
  return chosen && !list.includes(chosen) ? [chosen, ...list].sort().reverse() : list
}

/** A date (or month) filter. It passes on only a whole value. */
export function DateBox({ label, value, onDone, type = 'date' }: { label: string; value: string; onDone: (value: string) => void; type?: 'date' | 'month' }) {
  const id = useId()
  return (
    <Field label={label} htmlFor={id} className="w-44 gap-1 [&>label]:text-xs [&>label]:font-normal [&>label]:text-muted-foreground">
      {type === 'month' ? (
        <Select value={value} onValueChange={onDone}>
          <SelectTrigger id={id} className="bg-card pointer-coarse:h-11"><SelectValue placeholder="Pick a month" /></SelectTrigger>
          <SelectContent>
            {months(value).map((m) => <SelectItem key={m} value={m}>{MONTH.format(new Date(`${m}-01T00:00:00Z`))}</SelectItem>)}
          </SelectContent>
        </Select>
      ) : (
        <DateInput id={id} value={value} onChange={(next) => next && onDone(next)} />
      )}
    </Field>
  )
}
