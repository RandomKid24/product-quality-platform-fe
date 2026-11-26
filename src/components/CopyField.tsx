import { useId } from 'react'
import { CopyButton } from '@/components/ui/copy-button'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'

/** A read-only value with a copy button. The value is shown as the server sent it. */
export function CopyField({ label, value, about }: { label: string; value: string; /** Tells two fields apart for a screen reader. */ about?: string }) {
  const id = useId()
  return (
    <div className="grid gap-1">
      <label id={`${id}-label`} htmlFor={id} className="text-sm font-medium">{label}{about && <span className="sr-only"> {about}</span>}</label>
      <div className="flex gap-2">
        <Input id={id} readOnly value={value} onFocus={(e) => e.target.select()} className="min-w-0 flex-1 bg-card font-mono text-xs" />
        <CopyButton value={value} aria-describedby={`${id}-label`} onFail={() => toast.error('Could not copy. Select the text and copy it yourself.')} className="h-(--control-h) w-11 shrink-0 bg-card" />
      </div>
    </div>
  )
}
