import type { Result } from '@/api/costing'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

function Line({ label, value, strong, note }: { label: string; value: string; strong?: boolean; note?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <dt className={cn('text-sm', strong ? 'font-semibold' : 'text-muted-foreground')}>{label}{note && <span className="text-xs"> ({note})</span>}</dt>
      <dd className={cn('text-right text-sm [overflow-wrap:anywhere] tabular-nums', strong && 'text-base font-semibold')}>{value}</dd>
    </div>
  )
}

const Money = ({ label, value, ...rest }: { label: string; value: string; strong?: boolean; note?: string }) => <Line label={label} value={formatMoney(value)} {...rest} />

/** Shown as the server sent it. Nothing here is worked out in the browser. */
export function Figures({ result: r }: { result: Result }) {
  return (
    <div className="grid gap-4">
      <div className="rounded-lg border bg-card p-3">
        <p className="text-xs text-muted-foreground">{r.has_actual ? 'Profit on the actual price' : 'Profit on the quoted price'}</p>
        <p className={cn('text-2xl font-semibold [overflow-wrap:anywhere] tabular-nums', r.shown_profit.startsWith('-') && 'text-destructive')}>{formatMoney(r.shown_profit)}</p>
        <p className="text-xs text-muted-foreground">{r.shown_margin}% of the price</p>
      </div>
      <dl className="divide-y">
        <Money label="People" value={r.labour} />
        <Money label="Office rent" value={r.rent} />
        <Money label="AI tools" value={r.ai} note={`${r.ai_heads} using them`} />
        <Money label="Other costs" value={r.extra} />
        <Money label="Our cost" value={r.total} strong />
        <Money label={r.mode === 'margin' ? 'Price with the margin' : 'Price with the markup'} value={r.price} />
        <Money label="Profit at that price" value={r.profit} />
        <Money label="Quoted price" value={r.quoted} strong note={r.has_pitch ? 'your pitch' : undefined} />
        <Money label="Profit on the quote" value={r.quoted_profit} />
        <Line label="Margin on the quote" value={`${r.quoted_margin}%`} />
        {r.has_pitch && <Money label="Pitch compared with the price" value={r.quoted_vs_price} />}
        {r.actual !== undefined && <Money label="Actual price" value={r.actual} strong />}
        {r.actual_minus_quoted !== undefined && <Money label="Actual compared with the quote" value={r.actual_minus_quoted} />}
      </dl>
      {r.people.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold">People</h3>
          <ul className="divide-y">
            {r.people.map((p, i) => (
              <li key={i} className="py-2 text-sm">
                <p className="flex justify-between gap-3"><span className="min-w-0 [overflow-wrap:anywhere]">{p.name || p.role || `Person ${i + 1}`}</span><span className="tabular-nums">{formatMoney(p.cost)}</span></p>
                <p className="text-xs text-muted-foreground tabular-nums">{p.hours} hours at {formatMoney(p.rate)} an hour</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-muted-foreground">{r.months} months. A day is {r.hours_per_day} hours and a month is {r.hours_per_month}.</p>
    </div>
  )
}
