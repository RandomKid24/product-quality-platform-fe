import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useChangeError, useConvertError, useDeleteError, useForgetError, type ErrorDetail } from '@/api/errors'
import { useSession } from '@/api/session'
import { labelOf, type Meta, type SavedTicket } from '@/api/tickets'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ArrowRightIcon, BanIcon, CheckCircleIcon, ChevronDownIcon, PlusIcon, TrashIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/toast'
import { StatusBadge } from '@/tickets/badges'
import { showError, showWarning } from '@/tickets/notices'

const TOUCH = 'pointer-coarse:h-11'
/** These have their own buttons and endpoints, so the status menu leaves them out. */
const OWN_BUTTON = ['resolved', 'ignored']

export function ErrorActions({ error, meta, back }: { error: ErrorDetail; meta?: Meta; back: string }) {
  const resolve = useChangeError(error.id, showError)
  const ignore = useChangeError(error.id, showError)
  const status = useChangeError(error.id, showError)
  const [made, setMade] = useState<SavedTicket | null>(null)
  const convert = useConvertError(error.id, {
    made: (ticket) => {
      setMade(ticket)
      showWarning(ticket)
    },
    failed: showError,
  })
  const busy = resolve.isPending || ignore.isPending || status.isPending
  const role = useSession().data?.company?.role

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className={`bg-card ${TOUCH}`} loading={status.isPending} disabled={!meta || busy}
              aria-label={`Status: ${labelOf(meta?.error_statuses, error.status)}`}>
              <StatusBadge value={error.status} options={meta?.error_statuses} />
              <ChevronDownIcon className="text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {meta?.error_statuses.filter((o) => o.value !== error.status && !OWN_BUTTON.includes(o.value)).map((o) => (
              <DropdownMenuItem key={o.value} className="pointer-coarse:min-h-11" onSelect={() => status.mutate({ path: 'status/', status: o.value })}>{o.label}</DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button size="sm" className={TOUCH} loading={resolve.isPending} disabled={busy || error.status === 'resolved'} onClick={() => resolve.mutate({ path: 'resolve/' })}>
          {!resolve.isPending && <CheckCircleIcon />} Resolve
        </Button>
        <Button variant="outline" size="sm" className={`bg-card ${TOUCH}`} loading={ignore.isPending} disabled={busy || error.status === 'ignored'} onClick={() => ignore.mutate({ path: 'ignore/' })}>
          {!ignore.isPending && <BanIcon />} Ignore
        </Button>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <Button variant="ghost" size="sm" className={TOUCH} loading={convert.running}
            // detail is the click's number in a double click. A fast answer re-enables the button between the two, which would make a second ticket.
            onClick={(event) => { if (event.detail < 2) convert.start() }}>
            {!convert.running && <PlusIcon />} {made || error.linked_tickets.length ? 'Create another ticket' : 'Create ticket'}
          </Button>
          {(role === 'owner' || role === 'admin') && <DeleteError id={error.id} back={back} />}
        </div>
      </div>
      {made && (
        <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-success/40 bg-card p-3 text-sm">
          Ticket {made.key} was created.
          <Link to={`/tickets/${made.id}`} className="inline-flex items-center gap-1 font-medium text-primary hover:underline pointer-coarse:min-h-11">
            Open {made.key} <ArrowRightIcon className="size-4" />
          </Link>
        </p>
      )}
    </div>
  )
}

function DeleteError({ id, back }: { id: number; back: string }) {
  const [asking, setAsking] = useState(false)
  const remove = useDeleteError(id)
  const forget = useForgetError()
  const navigate = useNavigate()
  const confirm = () =>
    remove.mutate(undefined, {
      onError: showError,
      onSuccess: async () => {
        toast.success('Error deleted.')
        await navigate(back, { replace: true })
        forget(id)
      },
    })
  return (
    <>
      <Button variant="ghost" size="sm" className={`text-destructive hover:bg-destructive/10 hover:text-destructive ${TOUCH}`}
        loading={remove.isPending || remove.isSuccess} onClick={() => setAsking(true)} aria-label="Delete error">
        <TrashIcon /> Delete
      </Button>
      <AlertDialog open={asking} onOpenChange={setAsking} destructive title="Delete this error?"
        description="The error and its occurrences are removed for everyone. This cannot be undone." confirmLabel="Delete" onConfirm={confirm} />
    </>
  )
}
