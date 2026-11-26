import { useEffect, useState } from 'react'
import { useMeta, useTicketFilters, type Option } from '@/api/tickets'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { SearchInput } from '@/components/ui/search-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { FILTER_KEYS, type Change } from './useListFilters'

const SORTS: Option[] = [
  { value: '-created', label: 'Newest first' },
  { value: 'created', label: 'Oldest first' },
  { value: '-updated', label: 'Recently updated' },
  { value: 'updated', label: 'Least recently updated' },
  { value: '-priority', label: 'Priority, critical first' },
  { value: 'priority', label: 'Priority, low first' },
  { value: 'status', label: 'Status, open first' },
  { value: '-status', label: 'Status, closed first' },
  { value: 'title', label: 'Title, A to Z' },
  { value: '-title', label: 'Title, Z to A' },
]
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

function Search({ value, onChange }: { value: string; onChange: (q: string) => void }) {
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
      <label className="block" aria-label="Search tickets">
        <SearchInput value={text} onValueChange={setText} placeholder="Search title or key" className="[&_input]:h-(--control-h) [&_input]:bg-card" />
      </label>
    </div>
  )
}

/** `board` leaves out the status filter: the board has a column for each status. */
export function Filters({ params, change, clear, board }: { params: URLSearchParams; change: Change; clear: () => void; board?: boolean }) {
  const meta = useMeta().data
  const choices = useTicketFilters().data
  const [open, setOpen] = useState(false)
  const get = (key: string) => params.get(key) ?? ''
  const active = FILTER_KEYS.filter((key) => key !== 'q' && !(board && key === 'status') && get(key)).length
  // An address can hold a value that is not in the list (an old link). Keep it visible so it can be changed.
  const withCurrent = (options: Option[], value: string) =>
    !value || options.some((o) => o.value === value) ? options : [...options, { value, label: value }]
  const pick = (key: string, label: string, all: string, options: Option[]) => (
    <Pick label={label} all={all} value={get(key)} options={withCurrent(options, get(key))} onChange={(value) => change({ [key]: value })} />
  )
  const named = (list: { id: number; name: string }[] = []) => list.map((n) => ({ value: String(n.id), label: n.name }))

  return (
    <div className="mb-4 grid gap-2">
      <div className="flex gap-2">
        <Search value={get('q')} onChange={(q) => change({ q }, { replace: true })} />
        <Button variant="outline" className="h-(--control-h) md:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>
          Filters{active > 0 && ` (${active})`}
        </Button>
      </div>
      <div className={cn('grid-cols-2 gap-2 md:flex md:flex-wrap md:items-center', open ? 'grid' : 'hidden')}>
        {!board && pick('status', 'Status', 'All statuses', meta?.ticket_statuses ?? [])}
        {pick('priority', 'Priority', 'All priorities', meta?.ticket_priorities ?? [])}
        {pick('type', 'Type', 'All types', meta?.ticket_types ?? [])}
        {pick('product', 'Product', 'All products', named(choices?.products))}
        {pick('assigned', 'Assignee', 'All assignees', [
          { value: 'me', label: 'Assigned to me' },
          { value: 'unassigned', label: 'Unassigned' },
          ...named(choices?.assignees),
        ])}
        <label className="flex min-h-(--control-h) items-center gap-2 px-1 text-sm">
          <Checkbox checked={!!get('overdue')} onCheckedChange={(on) => change({ overdue: on === true ? '1' : '' })} />
          Overdue only
        </label>
        <div className="col-span-2 flex flex-wrap items-center gap-2 md:ml-auto">
          {(active > 0 || get('q')) && <Button variant="ghost" onClick={clear}>Clear filters</Button>}
          <div className="min-w-0 flex-1 md:flex-none">
            <Pick label="Sort by" value={get('sort') || '-created'} options={withCurrent(SORTS, get('sort'))} onChange={(sort) => change({ sort: sort === '-created' ? '' : sort })} />
          </div>
        </div>
      </div>
    </div>
  )
}
