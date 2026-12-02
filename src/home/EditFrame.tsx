import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { ArrowDownIcon, ArrowUpIcon, GripVerticalIcon, XIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

/** Wraps a widget while Home is being arranged: a handle to drag by, step buttons for keyboard and touch, and a remove button. */
export function EditFrame({ label, first, last, onMove, onRemove, onDragStart, onDropHere, children }: {
  label: string
  first: boolean
  last: boolean
  onMove: (step: -1 | 1) => void
  onRemove: () => void
  onDragStart: () => void
  onDropHere: () => void
  children: ReactNode
}) {
  const [over, setOver] = useState(false)
  return (
    <div draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', label); onDragStart() }}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onDropHere() }}
      className={cn('flex h-full cursor-grab flex-col gap-2 rounded-2xl p-2 outline-2 -outline-offset-2 outline-dashed outline-border active:cursor-grabbing', over && 'outline-primary')}>
      <div className="flex items-center gap-1 rounded-lg border bg-card p-1">
        <GripVerticalIcon aria-hidden className="size-4 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate text-xs font-semibold">{label}</span>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move ${label} earlier`} disabled={first} onClick={() => onMove(-1)}><ArrowUpIcon /></Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move ${label} later`} disabled={last} onClick={() => onMove(1)}><ArrowDownIcon /></Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${label}`} onClick={onRemove}><XIcon /></Button>
      </div>
      <div inert className="min-h-0 flex-1 opacity-60">{children}</div>
    </div>
  )
}
