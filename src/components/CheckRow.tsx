import { Checkbox } from '@/components/ui/checkbox'

/** A checkbox with its words, which can be tapped too. */
export function CheckRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm pointer-coarse:min-h-11">
      <Checkbox checked={checked} onCheckedChange={(on) => onChange(on === true)} /> {label}
    </label>
  )
}
