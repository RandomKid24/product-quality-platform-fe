import { Link, useParams } from 'react-router'
import { isStatus } from '@/api/client'
import { useQuote, type Quote } from '@/api/costing'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { ChevronLeftIcon, FileTextIcon, PrinterIcon } from '@/components/ui/icons'
import { SkeletonText } from '@/components/ui/skeleton'
import { formatDate, formatMoney } from '@/lib/format'

/** Made only from `quote/`. This page is shown to clients: nothing from the estimate itself may appear on it. */
function Sheet({ quote }: { quote: Quote }) {
  return (
    // "light" keeps it looking like paper, so it also prints well from dark mode.
    <article className="light mx-auto max-w-3xl rounded-xl border bg-card p-5 text-card-foreground shadow-sm sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <p className="text-xs font-semibold tracking-widest text-primary uppercase">Project quotation</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-3xl">{quote.name}</h1>
      <p className="mt-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">{quote.client_name && `Prepared for ${quote.client_name}, `}{formatDate(quote.quote_date)}</p>
      <table className="mt-8 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th scope="col" className="py-2 pr-3 font-medium">Item</th>
            <th scope="col" className="py-2 pr-3 font-medium">Scope</th>
            <th scope="col" className="py-2 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {quote.lines.map((line, i) => (
            <tr key={i} className="break-inside-avoid border-b align-top">
              <td className="py-3 pr-3 break-words">{line.label}</td>
              <td className="py-3 pr-3 whitespace-nowrap text-muted-foreground">{line.qty}</td>
              <td className="py-3 text-right whitespace-nowrap tabular-nums">{formatMoney(line.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 flex break-inside-avoid flex-wrap items-baseline justify-between gap-2">
        <span className="text-base font-semibold">Total</span>
        <span className="text-2xl font-semibold tabular-nums">{formatMoney(quote.price)}</span>
      </p>
    </article>
  )
}

const Missing = () => <EmptyState icon={<FileTextIcon />} title="Quote not found" description="The estimate does not exist, or it was deleted." />

function One({ id }: { id: number }) {
  const quote = useQuote(id)
  if (isStatus(quote.error, 404)) return <Missing />
  if (quote.data) return <Sheet quote={quote.data} />
  return quote.isError ? (
    <ErrorState title="Could not load this quote" description={quote.error.message}>
      <Button onClick={() => void quote.refetch()}>Try again</Button>
    </ErrorState>
  ) : (
    <div role="status" aria-label="Loading quote" className="mx-auto max-w-3xl"><SkeletonText lines={8} /></div>
  )
}

/** Outside the app shell, so no menu, name or notice ends up on paper or on a shared screen. */
export function ClientQuote() {
  const { id = '' } = useParams()
  const valid = /^\d{1,15}$/.test(id)
  return (
    <main className="min-h-dvh bg-background p-4 text-foreground sm:p-8 print:min-h-0 print:bg-transparent print:p-0">
      <div className="mx-auto mb-4 flex max-w-3xl flex-wrap justify-between gap-2 print:hidden">
        <Button asChild variant="ghost" size="sm" className="-ml-2 pointer-coarse:h-11"><Link to={valid ? `/costing/${id}` : '/costing'}><ChevronLeftIcon /> Back</Link></Button>
        <Button size="sm" className="pointer-coarse:h-11" onClick={() => window.print()}><PrinterIcon /> Print or save as PDF</Button>
      </div>
      {valid ? <One key={id} id={Number(id)} /> : <Missing />}
    </main>
  )
}
