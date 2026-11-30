import { Field } from '@/components/ui/label'
import { DateTimeInput } from '@/components/DateTimeField'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { labelOf, useChangeTicket, useDeleteTicket, useFollow, useForgetTicket, usePeople, type Meta, type Option, type TicketDetail } from '@/api/tickets'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { BellIcon, BellOffIcon, ChevronDownIcon, EditIcon, TrashIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/toast'
import { toIndiaInput } from '@/lib/format'
import { Priority, StatusBadge } from './badges'
import { showError, showWarning } from './notices'

const ROW = 'pointer-coarse:min-h-11'
const TOUCH = 'pointer-coarse:h-11'

const useChange = (id: number) => useChangeTicket(id, { saved: showWarning, failed: showError })

function Pick({ name, value, options, onPick, saving, children }: {
  name: string; value: string; options?: Option[]; onPick: (value: string) => void; saving: boolean; children: React.ReactNode
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={`bg-card ${TOUCH}`} loading={saving} disabled={!options} aria-label={`${name}: ${labelOf(options, value)}`}>
          {children}
          <ChevronDownIcon className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {options?.filter((o) => o.value !== value).map((o) => (
          <DropdownMenuItem key={o.value} className={ROW} onSelect={() => onPick(o.value)}>{o.label}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The row under the title: status, priority, follow, edit and delete. */
export function TicketToolbar({ ticket, meta, back }: { ticket: TicketDetail; meta?: Meta; back: string }) {
  const status = useChange(ticket.id)
  const priority = useChange(ticket.id)
  const follow = useFollow(ticket.id, showError)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Pick name="Status" value={ticket.status} options={meta?.ticket_statuses} saving={status.isPending}
        onPick={(value) => status.mutate({ path: 'status/', body: { status: value } })}>
        <StatusBadge value={ticket.status} options={meta?.ticket_statuses} />
      </Pick>
      <Pick name="Priority" value={ticket.priority} options={meta?.ticket_priorities} saving={priority.isPending}
        onPick={(value) => priority.mutate({ path: 'priority/', body: { priority: value } })}>
        <Priority value={ticket.priority} options={meta?.ticket_priorities} />
      </Pick>
      {ticket.is_overdue && <span className="text-sm font-semibold text-destructive">Overdue</span>}
      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
        <Button variant="ghost" size="sm" className={TOUCH} loading={follow.isPending} onClick={() => follow.mutate(!ticket.following)}>
          {!follow.isPending && (ticket.following ? <BellOffIcon /> : <BellIcon />)}
          {ticket.following ? 'Stop following' : 'Follow'}
        </Button>
        <Button asChild variant="ghost" size="sm" className={TOUCH}>
          <Link to={`/tickets/${ticket.id}/edit`} state={{ back }}><EditIcon /> Edit</Link>
        </Button>
        {ticket.can_delete && <DeleteTicket ticket={ticket} back={back} />}
      </div>
    </div>
  )
}

function DeleteTicket({ ticket, back }: { ticket: TicketDetail; back: string }) {
  const [asking, setAsking] = useState(false)
  const remove = useDeleteTicket(ticket.id)
  const forget = useForgetTicket()
  const navigate = useNavigate()
  const confirm = () =>
    remove.mutate(undefined, {
      onError: showError,
      onSuccess: async () => {
        toast.success(`${ticket.key} was deleted.`)
        await navigate(back, { replace: true })
        forget(ticket.id)
      },
    })
  return (
    <>
      <Button variant="ghost" size="sm" className={`text-destructive hover:bg-destructive/10 hover:text-destructive ${TOUCH}`}
        loading={remove.isPending || remove.isSuccess} onClick={() => setAsking(true)} aria-label="Delete ticket">
        <TrashIcon /> Delete
      </Button>
      <AlertDialog open={asking} onOpenChange={setAsking} destructive title={`Delete ${ticket.key}?`}
        description="The ticket and its comments are removed for everyone. This cannot be undone." confirmLabel="Delete" onConfirm={confirm} />
    </>
  )
}

/** Pick people in the menu; the whole new list is sent once, when the menu closes. */
export function Assignees({ ticket }: { ticket: TicketDetail }) {
  const [picked, setPicked] = useState<number[] | null>(null) // null: the menu is closed
  const people = usePeople(ticket.product?.id ?? null, picked !== null)
  const change = useChange(ticket.id)
  const current = ticket.assignees.map((p) => p.id)
  // Someone already on the ticket can stay even if they are no longer in the people list.
  const options = people.data && [...people.data, ...ticket.assignees.filter((a) => !people.data.some((p) => p.id === a.id))]
  const onOpenChange = (open: boolean) => {
    if (open) return setPicked(current)
    if (picked && (picked.length !== current.length || picked.some((id) => !current.includes(id))))
      change.mutate({ path: 'assign/', body: { assignees: picked } })
    setPicked(null)
  }
  return (
    <DropdownMenu open={picked !== null} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={`justify-self-start ${TOUCH}`} loading={change.isPending}>Change assignees</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-72 min-w-56 overflow-y-auto">
        {!options ? (
          <DropdownMenuItem disabled>{people.isError ? people.error.message : 'Loading people…'}</DropdownMenuItem>
        ) : options.length === 0 ? (
          <DropdownMenuItem disabled>Nobody can be assigned</DropdownMenuItem>
        ) : (
          options.map((person) => (
            <DropdownMenuCheckboxItem
              key={person.id}
              className={ROW}
              checked={picked?.includes(person.id) ?? false}
              onSelect={(event) => event.preventDefault()} // keep the menu open
              onCheckedChange={(on) => setPicked((now) => (on ? [...(now ?? []), person.id] : (now ?? []).filter((id) => id !== person.id)))}
            >
              {person.name}
            </DropdownMenuCheckboxItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function Deadline({ ticket }: { ticket: TicketDetail }) {
  const saved = ticket.deadline ? toIndiaInput(ticket.deadline) : ''
  const [typed, setTyped] = useState<string | null>(null)
  const value = typed ?? saved
  const change = useChange(ticket.id)
  const send = (deadline: string | null) =>
    change.mutate({ path: 'deadline/', body: { deadline } }, { onSuccess: () => setTyped(null) })
  return (
    <form className="grid gap-2" onSubmit={(event) => { event.preventDefault(); send(value) }}>
      <Field label="New deadline"><DateTimeInput value={value} onChange={setTyped} clearLabel="Clear new deadline" time="18:00" /></Field>
      <p className="text-xs text-muted-foreground">India time</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="outline" size="sm" className={TOUCH} disabled={!value || value === saved || change.isPending}>Save deadline</Button>
        {ticket.deadline && (
          <Button type="button" variant="ghost" size="sm" className={TOUCH} disabled={change.isPending} onClick={() => send(null)}>Remove deadline</Button>
        )}
      </div>
    </form>
  )
}
