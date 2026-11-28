import { FilterBar } from '@/components/ui/filter-bar'
import type { Option } from '@/api/tickets'

export interface ChipField { key: string; label: string; options?: Option[] }

/** Our filters on befui's filter bar, which speaks in the words on screen: this swaps them for the server's keys and values.
 *  A field with no options is a yes/no filter, sent as 1. */
export function FilterChips({ fields, value, onChange }: { fields: ChipField[]; value: Record<string, string>; onChange: (patch: Record<string, string>) => void }) {
  const rows = fields.map((field) => {
    const options = [...(field.options ?? [{ value: '1', label: 'Yes' }])]
    const now = value[field.key] ?? ''
    // An address can hold a value that is not in the list (an old link): show it as it is.
    if (now && !options.some((o) => o.value === now)) options.push({ value: now, label: now })
    // befui picks by the words, so two choices with the same words need telling apart.
    return { ...field, now, options: options.map((o) => (options.some((p) => p !== o && p.label === o.label) ? { ...o, label: `${o.label} (${o.value})` } : o)) }
  })
  return (
    <FilterBar
      className="[&_button]:pointer-coarse:min-h-11"
      fields={rows.map((r) => ({ key: r.label, label: r.label, options: r.options.map((o) => o.label) }))}
      value={Object.fromEntries(rows.filter((r) => r.now).map((r) => [r.label, r.options.find((o) => o.value === r.now)!.label]))}
      onChange={(next) => onChange(Object.fromEntries(
        rows.map((r) => [r.key, r.options.find((o) => o.label === next[r.label])?.value ?? '', r.now] as const)
          .filter(([, to, from]) => to !== from)
          .map(([key, to]) => [key, to]),
      ))}
    />
  )
}
