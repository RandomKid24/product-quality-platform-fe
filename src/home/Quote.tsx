import { useAnotherQuote } from '@/api/home'
import { Button } from '@/components/ui/button'
import { glass } from '@/components/ui/floating-shell'
import { RefreshIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils'
import { showError } from '@/tickets/notices'

export function Quote({ today }: { today: string }) {
  const another = useAnotherQuote()
  const quote = another.data?.quote ?? today
  return (
    <section aria-label="Line for today" className={cn(glass, 'flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2')}>
      <p aria-live="polite" className="min-w-0 flex-1 basis-60 text-sm font-medium [overflow-wrap:anywhere]">{quote}</p>
      <Button variant="ghost" size="sm" className="-mr-2 pointer-coarse:h-11" loading={another.isPending} disabled={another.isPending} onClick={() => another.mutate(quote, { onError: showError })}>
        {!another.isPending && <RefreshIcon />} Show another line
      </Button>
    </section>
  )
}
