import { Button } from '@/components/ui/button'
import { CopyIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/toast'

/** Copies the server's summary exactly as it wrote it. */
export function CopySummary({ text }: { text: string }) {
  if (!text) return null
  const failed = () => toast.error('Could not copy. Your browser did not allow it.')
  return (
    <Button variant="outline" size="sm" className="bg-card pointer-coarse:h-11"
      onClick={() => void (async () => navigator.clipboard.writeText(text))().then(() => toast.success('Summary copied.'), failed)}>
      <CopyIcon /> Copy summary
    </Button>
  )
}
