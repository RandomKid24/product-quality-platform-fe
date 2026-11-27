import { useEffect, useState } from 'react'
import type { Option } from '@/api/tickets'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { SearchInput } from '@/components/ui/search-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Change } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'

/** The select needs a value for "no filter"; it never reaches the address. */
const ALL = 'all'

function Pick({ label, all, value, options, onChange }: { label: string; all?: string; value: string; options: Option[]; onChange: (value: string) => void }) {
  return (
    <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? '' : next)}>
      <SelectTrigger aria-label={label} className="min-w-0 bg-card md:w-auto md:min-w-36">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="min-w-52">
        {all && <SelectItem value={ALL}>{all}</SelectItem>}
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

export function Search({ value, onChange, label, placeholder }: { value: string; onChange: (q: string) => void; label: string; placeholder: string }) {
  const [text, setText] = useState(value)
  const [shown, setShown] = useState(value)
  // The address changed underneath (back button, clear filters): show what it says.
  if (value !== shown) {
    setShown(value)
    if (value !== text.trim()) setText(value)
  }
  useEffect(() => {
    if (text.trim() === value) return
    const timer = setTimeout(() => onChange(text.trim()), 300)
    return () => clearTimeout(timer)
  }, [text, value, onChange])
  return (
    <div className="min-w-0 flex-1 md:max-w-72">
      <label className="block" aria-label={label}>
        <SearchInput value={text} onValueChange={setText} placeholder={placeholder} className="[&_input]:h-(--control-h) [&_input]:bg-card" />
      </label>
    </div>
  )
}

export interface Toggle { key: string; label: string }
export interface FilterPick { key: string; label: string; all: string; options: Option[] }

/** The search, filters and sort above a list. Every setting lives in the page address under the server's name. */
export function FilterBar({ params, change, clear, search, picks, toggle, sorts, defaultSort }: {
  params: URLSearchParams
  change: Change
  clear: () => void
  search: { label: string; placeholder: string }
  picks: FilterPick[]
  /** Yes/no filters, each sent as 1. */
  toggle?: Toggle | Toggle[]
  /** Leave both out for a list the server does not sort. */
  sorts?: Option[]
  defaultSort?: string
}) {
  const [open, setOpen] = useState(false)
  const get = (key: string) => params.get(key) ?? ''
  const toggles = [toggle ?? []].flat()
  const active = [...picks, ...toggles].filter((p) => get(p.key)).length
  // An address can hold a value that is not in the list (an old link). Keep it visible so it can be changed.
  const withCurrent = (options: Option[], value: string) =>
    !value || options.some((o) => o.value === value) ? options : [...options, { value, label: value }]

  return (
    <div className="mb-4 grid gap-2">
      <div className="flex gap-2">
        <Search value={get('q')} onChange={(q) => change({ q }, { replace: true })} {...search} />
        <Button variant="outline" className="h-(--control-h) md:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>
          Filters{active > 0 && ` (${active})`}
        </Button>
      </div>
      <div className={cn('grid-cols-2 gap-2 md:flex md:flex-wrap md:items-center', open ? 'grid' : 'hidden')}>
        {picks.map(({ key, label, all, options }) => (
          <Pick key={key} label={label} all={all} value={get(key)} options={withCurrent(options, get(key))} onChange={(value) => change({ [key]: value })} />
        ))}
        {toggles.map((t) => (
          <label key={t.key} className="flex min-h-(--control-h) items-center gap-2 px-1 text-sm">
            <Checkbox checked={!!get(t.key)} onCheckedChange={(on) => change({ [t.key]: on === true ? '1' : '' })} />
            {t.label}
          </label>
        ))}
        <div className="col-span-2 flex flex-wrap items-center gap-2 md:ml-auto">
          {(active > 0 || get('q')) && <Button variant="ghost" onClick={clear}>Clear filters</Button>}
          {sorts && (
            <div className="min-w-0 flex-1 md:flex-none">
              <Pick label="Sort by" value={get('sort') || (defaultSort ?? '')} options={withCurrent(sorts, get('sort'))} onChange={(sort) => change({ sort: sort === defaultSort ? '' : sort })} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
