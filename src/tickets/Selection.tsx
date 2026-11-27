import { useState } from 'react'
import { useDeleteTickets, type Ticket } from '@/api/tickets'
import { MarkRead } from '@/components/MarkRead'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { TrashIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/toast'
import { showError } from './notices'

const count = (n: number) => `${n} ${n === 1 ? 'ticket' : 'tickets'}`

/** The bar above the list: tick the whole page, and delete what is ticked. */
export function SelectionBar({ tickets, selected, onSelect }: { tickets: Ticket[]; selected: number[]; onSelect: (ids: number[]) => void }) {
  const [asking, setAsking] = useState(false)
  const remove = useDeleteTickets()
  const all = selected.length === tickets.length
  const confirm = () => {
    const ids = selected
    remove.mutate(ids, {
      onError: showError,
      // The list does not say which tickets this person may delete, so the server skips the others.
      onSuccess: ({ deleted }) => {
        onSelect([])
        toast.success(`Deleted ${deleted} of ${count(ids.length)}.`, deleted < ids.length ? 'You can only delete tickets you created.' : undefined)
      },
    })
  }
  return (
    <div className="flex min-h-12 flex-wrap items-center gap-3 border-b px-4 py-2">
      <label className="flex min-h-8 items-center gap-3 text-sm text-muted-foreground pointer-coarse:min-h-11">
        <Checkbox
          aria-label="Select all tickets on this page"
          checked={all ? true : selected.length > 0 ? 'indeterminate' : false}
          onCheckedChange={() => onSelect(all ? [] : tickets.map((t) => t.id))}
        />
        {selected.length ? `${selected.length} selected` : 'Select all'}
      </label>
      {selected.length > 0 && (
        <div className="ml-auto flex flex-wrap gap-2">
          <MarkRead kind="ticket" ids={selected} onDone={() => onSelect([])} />
          <Button variant="outline" size="sm" className="text-destructive hover:text-destructive pointer-coarse:h-11" loading={remove.isPending} onClick={() => setAsking(true)}>
            <TrashIcon /> Delete {count(selected.length)}
          </Button>
        </div>
      )}
      <AlertDialog open={asking} onOpenChange={setAsking} destructive title={`Delete ${count(selected.length)}?`}
        description="Only tickets you are allowed to delete are removed, with their comments. This cannot be undone." confirmLabel="Delete" onConfirm={confirm} />
    </div>
  )
}
