import { useMarkSelected } from '@/api/inbox'
import { Button } from '@/components/ui/button'
import { CheckIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/toast'
import { showError } from '@/tickets/notices'

export function MarkRead({ kind, ids, onDone }: { kind: 'ticket' | 'error'; ids: number[]; onDone: () => void }) {
  const mark = useMarkSelected(kind)
  return (
    <Button variant="outline" size="sm" className="bg-card pointer-coarse:h-11" loading={mark.isPending} disabled={mark.isPending}
      onClick={() => mark.mutate(ids, { onError: showError, onSuccess: ({ marked }) => { onDone(); toast.success(`Marked ${marked} as read.`) } })}>
      {!mark.isPending && <CheckIcon />} Mark as read
    </Button>
  )
}

export const UnreadDot = () => <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"><span className="sr-only">Unread</span></span>
