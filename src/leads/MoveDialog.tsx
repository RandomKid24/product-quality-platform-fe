import { zodResolver } from '@hookform/resolvers/zod'
import { useRef } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { ApiError } from '@/api/client'
import { useMoveLead, type Lead } from '@/api/leads'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ArrowRightIcon, XIcon } from '@/components/ui/icons'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { applyServerErrors } from '@/lib/formErrors'
import { showError } from '@/tickets/notices'

/** The stages that need money, and what to call it. The server checks the amount itself. */
const AMOUNT_LABELS: Record<string, string> = { quote_sent: 'Amount quoted', won: 'Amount it was won for' }

export interface PendingMove { lead: Lead; status: string; label: string }

const schema = (amount: boolean) =>
  z.object({
    reason: z.string().trim().min(1, 'Say why you are moving this lead.').max(1000, 'Use at most 1000 characters.'),
    amount: amount ? z.string().trim().min(1, 'Enter the amount.') : z.string(),
  })

function Form({ move, close }: { move: PendingMove; close: () => void }) {
  const save = useMoveLead()
  const amountLabel = AMOUNT_LABELS[move.status]
  const { register, handleSubmit, setError, formState: { errors } } = useForm({
    resolver: zodResolver(schema(!!amountLabel)),
    defaultValues: { reason: '', amount: '' },
  })
  const submit = handleSubmit(async ({ reason, amount }) => {
    try {
      await save.mutateAsync({ id: move.lead.id, status: move.status, reason, ...(amountLabel && { amount }) })
      toast.success(`${move.lead.full_name} moved to ${move.label}.`)
      close()
    } catch (error) {
      if (applyServerErrors(error as Error, setError, ['reason', 'amount'])) return
      showError(error as Error)
      // The board is already reloading. Asking again would make no sense for a lead that changed or is gone.
      if (error instanceof ApiError && (error.status === 409 || error.status === 404)) close()
    }
  })
  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-4">
      <Field label="Reason" error={errors.reason?.message}>
        <Textarea {...register('reason')} className="min-h-20 bg-card" />
      </Field>
      {amountLabel && (
        <Field label={amountLabel} hint="In rupees." error={errors.amount?.message}>
          <Input {...register('amount')} inputMode="decimal" autoComplete="off" className="bg-card" />
        </Field>
      )}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={close}><XIcon /> Cancel</Button>
        <Button type="submit" loading={save.isPending} disabled={save.isPending}>{!save.isPending && <ArrowRightIcon />} Move</Button>
      </DialogFooter>
    </form>
  )
}

/**
 * Asks why before a lead moves. Nothing moves until the server says yes, so cancelling leaves the card where it was.
 * It is opened from a menu item that is gone by then, so `returnFocus` says where the keyboard goes afterwards.
 */
export function MoveDialog({ move, onClose, returnFocus }: { move: PendingMove | null; onClose: () => void; returnFocus: (id: number) => void }) {
  const last = useRef(0)
  return (
    <Dialog open={!!move} onOpenChange={(open) => !open && onClose()}>
      {move && (
        <DialogContent onOpenAutoFocus={() => { last.current = move.lead.id }} onCloseAutoFocus={(event) => { event.preventDefault(); returnFocus(last.current) }}>
          <DialogHeader>
            <DialogTitle>Move to {move.label}</DialogTitle>
            <DialogDescription className="[overflow-wrap:anywhere]">{move.lead.full_name}</DialogDescription>
          </DialogHeader>
          <Form move={move} close={onClose} />
        </DialogContent>
      )}
    </Dialog>
  )
}
