import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'
import type { Option } from '@/api/tickets'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

/** A befui select as a labelled form field. A value cannot be an empty string, so use a word such as "any". */
export function SelectField<T extends FieldValues>({ control, name, label, options, error, hint, placeholder, disabled }: {
  control: Control<T>; name: Path<T>; label: string; options: Option[]
  error?: string; hint?: string; placeholder?: string; disabled?: boolean
}) {
  return (
    <Field label={label} error={error} hint={hint}>
      <Controller control={control} name={name} render={({ field }) => (
        <Select value={field.value} onValueChange={field.onChange}>
          <SelectTrigger aria-label={label} disabled={disabled} aria-invalid={!!error} className="bg-card pointer-coarse:h-11"><SelectValue placeholder={placeholder} /></SelectTrigger>
          <SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
        </Select>
      )} />
    </Field>
  )
}
