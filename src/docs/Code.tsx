import { CopyButton } from '@/components/ui/copy-button'
import { toast } from '@/components/ui/toast'

/** Example code from the server, shown as text and never as HTML. */
export function Code({ code, label }: { code: string; label: string }) {
  return (
    <div className="relative">
      <pre tabIndex={0} aria-label={label} className="overflow-x-auto rounded-lg border bg-muted p-3 pr-14 font-mono text-xs leading-5"><code>{code}</code></pre>
      <CopyButton value={code} aria-label={`Copy: ${label}`} onFail={() => toast.error('Could not copy. Select the text and copy it yourself.')} className="absolute top-2 right-2 bg-card pointer-coarse:size-11" />
    </div>
  )
}
