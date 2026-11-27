import { Button } from '@/components/ui/button'

/** A row of choices where one is on, such as a language. */
export function Pick({ label, options, value, onChange }: { label: string; options: { value: string; label: string }[]; value: string; onChange: (value: string) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((o) => (
        <Button key={o.value} type="button" variant="ghost" size="sm" aria-pressed={o.value === value} onClick={() => onChange(o.value)}
          className="pointer-coarse:h-11 aria-pressed:bg-primary aria-pressed:text-primary-foreground">{o.label}</Button>
      ))}
    </div>
  )
}
