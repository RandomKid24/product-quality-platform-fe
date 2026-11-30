import { useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

/** A dialog that is open while it is on screen, and scrolls when the phone is short. */
export function Modal({ title, description, onClose, children, className }: {
  title: string; description?: string; onClose: () => void; children: ReactNode; className?: string
}) {
  // There is no Radix trigger here, so remember what opened the dialog and give the focus back to it.
  const opener = useRef<HTMLElement | null>(null)
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={cn('max-h-[calc(100dvh-2rem)] max-w-lg overflow-y-auto', className)}
        onOpenAutoFocus={() => { opener.current = document.activeElement as HTMLElement | null }}
        onCloseAutoFocus={(event) => { event.preventDefault(); opener.current?.focus() }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}
