import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { PlusIcon, XIcon } from '@/components/ui/icons'
import { TimePicker } from '@/components/ui/time-picker'

/**
 * A time that may be left empty, as "HH:MM". befui's time picker always shows a time, so while the
 * field is empty there is a button instead: nothing is filled in until it is pressed.
 */
export function TimeField<T extends FieldValues>({ control, name, label, error, start }: {
  control: Control<T>
  name: FieldPath<T>
  label: string
  error?: string
  /** The time shown first when one is added. */
  start: string
}) {
  const { field } = useController({ control, name })
  const word = label.toLowerCase()
  return (
    <div role="group" aria-label={label} className="grid content-start gap-1.5">
      <span aria-hidden="true" className="text-[13px] font-medium leading-none">{label}</span>
      {field.value ? (
        <div className="flex items-center gap-1">
          <TimePicker value={field.value} onValueChange={field.onChange} className="h-9 flex-1 bg-card pointer-coarse:h-11" />
          <Button type="button" variant="ghost" size="icon" aria-label={`Clear ${word}`} onClick={() => field.onChange('')}><XIcon /></Button>
        </div>
      ) : (
        <Button type="button" variant="outline" className="justify-start bg-card pointer-coarse:h-11" onClick={() => field.onChange(start)}><PlusIcon /> Add {word} time</Button>
      )}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
