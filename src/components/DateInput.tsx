import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form'
import { DatePicker } from '@/components/ui/date-picker'
import { cn } from '@/lib/utils'

const two = (n: number) => String(n).padStart(2, '0')
/** A calendar day as "YYYY-MM-DD". Read and written with local getters, so no time zone can move it. */
const toDate = (text: string) => (/^\d{4}-\d\d-\d\d$/.test(text) ? new Date(`${text}T00:00`) : undefined)
const toText = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`

export interface DateInputProps {
  value: string
  onChange: (value: string) => void
  /** Offer a button that empties the field. */
  clearable?: boolean
  /** Days before this "YYYY-MM-DD" cannot be picked. */
  min?: string
  className?: string
  'aria-label'?: string
  // Set by `Field`.
  id?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

/** befui's date picker, holding the same text the server takes. */
export function DateInput({ value, onChange, clearable, min, className, 'aria-invalid': invalid, 'aria-label': label, ...field }: DateInputProps) {
  const first = min ? toDate(min) : undefined
  const picker = (
    <DatePicker
      {...field}
      value={toDate(value)}
      onChange={(date) => onChange(date ? toText(date) : '')}
      invalid={invalid}
      clearable={clearable}
      disabledDays={first && ((day) => day < first)}
      className={cn('bg-card', className)}
    />
  )
  // A field with no visible label of its own is named as a group.
  return label ? <div role="group" aria-label={label}>{picker}</div> : picker
}

/** `DateInput` for a React Hook Form field. Put it inside `Field`. */
export function DateField<T extends FieldValues>({ control, name, ...props }: Omit<DateInputProps, 'value' | 'onChange'> & { control: Control<T>; name: FieldPath<T> }) {
  const { field } = useController({ control, name })
  return <DateInput {...props} value={field.value ?? ''} onChange={field.onChange} />
}
