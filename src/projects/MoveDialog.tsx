import { useState } from 'react'
import { useProductChange } from '@/api/products'
import { moveStage, type Lifecycle } from '@/api/projects'
import { Modal } from '@/components/Modal'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ArrowRightIcon, XIcon } from '@/components/ui/icons'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { TextArea } from '@/components/TextArea'

/** `to` is the phase already chosen, when the person dragged the card there. */
export function MoveDialog({ project, to: chosen, onClose }: { project: Lifecycle; to?: string; onClose: () => void }) {
  const choices = project.nodes.filter((n) => n.state !== 'off' && n.key !== project.stage)
  const [to, setTo] = useState(choices.find((n) => n.key === chosen)?.key ?? project.next_stage ?? choices[0]?.key ?? '')
  const [reason, setReason] = useState('')
  const move = useProductChange((body: { to: string; reason: string }) => moveStage(project.id, body))
  const submit = () =>
    move.mutate({ to, reason: reason.trim() }, { onSuccess: (moved) => { toast.success(`Moved to ${moved.stage_label}.`); onClose() } })
  return (
    <Modal title="Move to another phase" description="The reason is written in the project log, and the team is told." onClose={onClose}>
      <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (!move.isPending) submit() }}>
        <Field label="Move to">
          <Select value={to} onValueChange={setTo}>
            <SelectTrigger aria-label="Move to" className="pointer-coarse:h-11"><SelectValue placeholder="Pick a phase" /></SelectTrigger>
            <SelectContent>{choices.map((n) => <SelectItem key={n.key} value={n.key}>{n.label}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <Field label="Why are you moving it?"><TextArea value={reason} maxLength={5000} onChange={(e) => setReason(e.target.value)} /></Field>
        {move.error && <Alert variant="danger">{move.error.message}</Alert>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" className="pointer-coarse:h-11" onClick={onClose}><XIcon /> Cancel</Button>
          <Button type="submit" className="pointer-coarse:h-11" loading={move.isPending} disabled={move.isPending || !to}>{!move.isPending && <ArrowRightIcon />} Move project</Button>
        </div>
      </form>
    </Modal>
  )
}
