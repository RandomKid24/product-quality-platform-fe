import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form'
import { DateTimePicker } from '@/components/ui/datetime-picker'
import { cn } from '@/lib/utils'

const two = (n: number) => String(n).padStart(2, '0')
/**
 * The value is "YYYY-MM-DDTHH:MM" as written on the office clock. The picker wants a Date, so the same
 * numbers go in and come out through local getters: the browser's time zone never moves them.
 */
const toDate = (text: string) => (text ? new Date(text.length === 10 ? `${text}T00:00` : text) : undefined)
const toText = (date: Date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(date.getHours())}:${two(date.getMinutes())}`

export interface DateTimeInputProps {
  value: string
  onChange: (value: string) => void
  /** Names the button that empties the field. */
  clearLabel: string
  /** "YYYY-MM-DD": the day this field is most likely about. */
  day?: string
  /** The time filled in when only a day is picked. */
  time?: string
  className?: string
  // Set by `Field`.
  id?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

export function DateTimeInput({ value, onChange, day, time, className, ...props }: DateTimeInputProps) {
  return (
    <DateTimePicker
      {...props}
      value={toDate(value)}
      onChange={(date) => onChange(date ? toText(date) : '')}
      defaultDay={day ? toDate(day) : undefined}
      defaultTime={time}
      minuteStep={1}
      className={cn('bg-card', className)}
    />
  )
}

/** `DateTimeInput` for a React Hook Form field. Put it inside `Field`. */
export function DateTimeField<T extends FieldValues>({ control, name, ...props }: Omit<DateTimeInputProps, 'value' | 'onChange'> & { control: Control<T>; name: FieldPath<T> }) {
  const { field } = useController({ control, name })
  return <DateTimeInput {...props} value={field.value ?? ''} onChange={field.onChange} />
}
