import { useMeta, useTicketFilters, type Named, type Option } from '@/api/tickets'
import { FilterBar } from '@/components/FilterBar'
import type { Change } from '@/lib/useListFilters'
import { namedOptions } from '@/lib/options'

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
/** `board` leaves out the status filter: the board has a column for each status. */
export function Filters({ params, change, clear, board }: { params: URLSearchParams; change: Change; clear: () => void; board?: boolean }) {
  const meta = useMeta().data
  const choices = useTicketFilters().data
  const named = (list: Named[] = []) => namedOptions(list)
  return (
    <FilterBar
      params={params}
      change={change}
      clear={clear}
      search={{ label: 'Search tickets', placeholder: 'Search title or key' }}
      picks={[
        ...(board ? [] : [{ key: 'status', label: 'Status', all: 'All statuses', options: meta?.ticket_statuses ?? [] }]),
        { key: 'priority', label: 'Priority', all: 'All priorities', options: meta?.ticket_priorities ?? [] },
        { key: 'type', label: 'Type', all: 'All types', options: meta?.ticket_types ?? [] },
        { key: 'product', label: 'Product', all: 'All products', options: named(choices?.products) },
        {
          key: 'assigned', label: 'Assignee', all: 'All assignees',
          options: [{ value: 'me', label: 'Assigned to me' }, { value: 'unassigned', label: 'Unassigned' }, ...named(choices?.assignees)],
        },
      ]}
      toggle={{ key: 'overdue', label: 'Overdue only' }}
      sorts={SORTS}
      defaultSort="-created"
    />
  )
}
