import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useSearch, type SearchGroup, type SearchItem } from '@/api/inbox'
import { Button } from '@/components/ui/button'
import { CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { SearchIcon } from '@/components/ui/icons'
import { appPath } from '@/lib/appPath'
import { useDebounced } from '@/lib/useDebounced'
import { resultPath } from './resultPath'

/** Pages with no screen here are left out. Other results with none stay, but cannot be chosen. */
const shown = (groups: SearchGroup[]) =>
  groups
    .map((g) => ({ ...g, items: g.kind === 'pages' ? g.items.filter((item) => appPath(item.url)) : g.items }))
    .filter((g) => g.items.length > 0)

function Results({ close }: { close: () => void }) {
  const [text, setText] = useState('')
  const q = useDebounced(text.trim(), 250)
  const search = useSearch(q)
  const navigate = useNavigate()
  const waiting = search.isFetching || q !== text.trim()
  const groups = search.data && !search.isError ? shown(search.data.groups) : []
  const choose = (path: string) => {
    close()
    void navigate(path)
  }
  const row = (group: SearchGroup, item: SearchItem, key: string) => {
    const path = resultPath(group.kind, item)
    return (
      <CommandItem key={key} value={key} disabled={!path} onSelect={() => path && choose(path)} className="items-start">
        <span className="grid min-w-0 gap-0.5">
          <span className="[overflow-wrap:anywhere]">{item.title}</span>
          <span className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{item.subtitle}{!path && ' · no screen for this here yet'}</span>
          {item.snippet && <span className="line-clamp-2 text-xs text-muted-foreground [overflow-wrap:anywhere]">{item.snippet}</span>}
        </span>
      </CommandItem>
    )
  }
  return (
    <>
      <CommandInput value={text} onValueChange={setText} maxLength={140} placeholder="Search or jump to a page" aria-label="Search" />
      <p aria-live="polite" className="px-4 text-xs text-muted-foreground empty:hidden">
        {waiting ? <span className="block py-2">Searching…</span> : !search.isError && groups.length === 0 ? <span className="block py-6 text-center text-sm">Nothing found.</span> : null}
      </p>
      {search.isError && !waiting && <p role="alert" className="px-4 py-4 text-sm">{search.error.message}</p>}
      <CommandList className="max-h-[min(26rem,55vh)] empty:p-0">
        {/* While the next answer is on its way the old one is not offered, so Enter cannot open a stale result. */}
        {!waiting && groups.map((group, g) => (
          <CommandGroup key={g} heading={group.label}>
            {group.items.map((item, i) => row(group, item, `${g}-${i}`))}
          </CommandGroup>
        ))}
      </CommandList>
    </>
  )
}

/** The bar in the middle of the top row, and Ctrl+K or Cmd+K from anywhere. */
export function Search() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || e.altKey) return
      e.preventDefault()
      setOpen((was) => !was)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return (
    <>
      {/* An icon on a narrow screen; from there up, the bar from befui's floating shell. */}
      <Button variant="ghost" size="icon-sm" aria-label="Search or jump to a page" aria-keyshortcuts="Control+K Meta+K" onClick={() => setOpen(true)}
        className="pointer-coarse:size-11 lg:w-full lg:max-w-md lg:justify-start lg:gap-2.5 lg:rounded-xl lg:border lg:bg-card lg:px-3 lg:font-normal lg:text-muted-foreground lg:shadow-sm">
        <SearchIcon />
        <span aria-hidden className="mr-auto hidden truncate lg:inline">Search or jump to a page</span>
        <kbd aria-hidden className="hidden rounded-md border px-1.5 font-mono text-[11px] lg:inline">⌘K</kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen} label="Search" shouldFilter={false}>
        <Results close={() => setOpen(false)} />
      </CommandDialog>
    </>
  )
}
