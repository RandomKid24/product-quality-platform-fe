import { useEffect, useState, type ReactNode } from 'react'
import type { Option } from '@/api/tickets'
import { Button } from '@/components/ui/button'
import { FilterBar as Chips } from '@/components/ui/filter-bar'
import { glass } from '@/components/ui/floating-shell'
import { ArrowUpDownIcon, XIcon } from '@/components/ui/icons'
import { SearchInput } from '@/components/ui/search-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Change } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'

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
    <div className="min-w-0 flex-1 max-md:basis-full md:max-w-80">
      <label className="block" aria-label={label}>
        <SearchInput value={text} onValueChange={setText} placeholder={placeholder} className="[&_input]:h-(--control-h) [&_input]:bg-card" />
      </label>
    </div>
  )
}

export interface Toggle { key: string; label: string }
export interface FilterPick { key: string; label: string; all: string; options: Option[] }

/** The search, filters and sort above a list. Every setting lives in the page address under the server's name. */
export function FilterBar({ params, change, clear, search, picks, toggle, sorts, defaultSort, children }: {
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
  /** More filters, such as date boxes: a second row of the same bar. */
  children?: ReactNode
}) {
  const get = (key: string) => params.get(key) ?? ''
  const fields = [...picks, ...[toggle ?? []].flat()]
  const value = Object.fromEntries(fields.map((f) => [f.key, get(f.key)]))
  const filtered = fields.some((f) => get(f.key)) || !!get('q')
  const sort = get('sort') || (defaultSort ?? '')
  // An address can hold a sort that is not in the list (an old link). Keep it visible so it can be changed.
  const orders = !sorts || !sort || sorts.some((o) => o.value === sort) ? sorts : [...sorts, { value: sort, label: sort }]

  return (
    <div className={cn(glass, 'mb-4 flex flex-wrap items-center gap-2 p-2')}>
      <Search value={get('q')} onChange={(q) => change({ q }, { replace: true })} {...search} />
      {fields.length > 0 && <Chips fields={fields} value={value} onChange={(key, next) => change({ [key]: next })} />}
      <div className="ml-auto flex min-w-0 items-center gap-2 max-md:w-full">
        {filtered && <Button variant="ghost" size="sm" className="pointer-coarse:h-11" onClick={clear}><XIcon /> Clear filters</Button>}
        {orders && (
          <Select value={sort} onValueChange={(next) => change({ sort: next === defaultSort ? '' : next })}>
            <SelectTrigger aria-label="Sort by" className="ml-auto w-auto min-w-0 gap-2 bg-card">
              <ArrowUpDownIcon className="size-4 shrink-0 text-muted-foreground" /><SelectValue />
            </SelectTrigger>
            <SelectContent align="end" className="min-w-56">
              {orders.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      </div>
      {children && <div className="flex basis-full flex-wrap items-end gap-3 border-t px-1 pt-2">{children}</div>}
    </div>
  )
}
