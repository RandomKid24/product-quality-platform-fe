import type { Payslip } from '@/api/payroll'
import { glass } from '@/components/ui/floating-shell'
import { formatDate, formatPay } from '@/lib/format'
import { cn } from '@/lib/utils'

function Lines({ title, rows }: { title: string; rows: [string, string | number | null | undefined][] }) {
  return (
    <section aria-label={title} className={cn(glass, 'grid content-start gap-2 p-4')}>
      <h2 className="text-sm font-semibold">{title}</h2>
      <dl className="grid gap-1.5">
        {rows.filter(([, value]) => value !== null && value !== undefined && value !== '').map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-3 text-sm">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** One stored payslip and how it was worked out. Every figure is the server's; nothing is added up here. */
export function PayslipView({ slip }: { slip: Payslip }) {
  const { calc } = slip
  const pay = (text: string | null | undefined) => (text ? formatPay(text, slip.currency) : null)
  return (
    <div className="grid gap-3">
      <section aria-label="Take home" className={cn(glass, 'grid gap-1 p-4')}>
        <p className="text-sm text-muted-foreground">{slip.user.name} · {slip.run.label}</p>
        <p className="text-3xl font-semibold tracking-tight tabular-nums">{pay(slip.gross)}</p>
        <p className="text-sm text-muted-foreground">Gross pay. Deducted: {pay(slip.deduction)}.</p>
      </section>
      <div className="grid gap-3 md:grid-cols-2">
        <Lines title="Days" rows={[
          ['Working days', slip.working_days],
          ['Days in the cycle', calc.cycle_days],
          ['Days on the payroll', calc.paid_days],
          ['Joined on', calc.joined_on],
          ['Paid leave', slip.paid_leave_days],
          ['Unpaid leave', slip.unpaid_leave_days],
          ['Taken off for lateness', calc.late_days],
          ['Payable days', slip.payable_days],
        ]} />
        <Lines title="Money" rows={[
          ['Monthly salary', pay(calc.monthly)],
          ['Day rate', pay(slip.daily_rate)],
          ['Half day', pay(slip.half_day_value)],
          ['Earned', pay(calc.earned)],
          ['Late charges taken off', pay(calc.cash)],
          ['Charges before the limit', calc.uncapped],
          ['Expenses repaid', pay(calc.back)],
          ['Gross pay', pay(slip.gross)],
        ]} />
      </div>
      {calc.events.length > 0 && (
        <section aria-label="Late arrivals" className={cn(glass, 'grid gap-2 p-4')}>
          <h2 className="text-sm font-semibold">Late arrivals</h2>
          {/[1-9]/.test(calc.late_count) && <p className="text-sm text-muted-foreground">Half days charged for lateness: {calc.late_count}</p>}
          <ul className="divide-y">
            {calc.events.map((event, i) => (
              <li key={`${event.date}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 text-sm">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="font-medium">{event.day_label ?? formatDate(event.date)}</p>
                  {/* The server's own sentence writes the date as 2026-10-02, so its separate facts are used when they are there. */}
                  <p className="text-muted-foreground">
                    {event.check_in && event.shift_start ? `Checked in at ${event.check_in}, ${event.late_minutes} min after the ${event.shift_start} shift start.` : event.reason}
                  </p>
                  {event.rule && <p className="text-xs text-muted-foreground">{event.rule}</p>}
                </div>
                <p className="tabular-nums">{event.band === 'half_day' ? 'Half day' : event.amount ? formatPay(event.amount, event.currency) : null}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {slip.reimbursements.length > 0 && (
        <section aria-label="Expenses repaid" className={cn(glass, 'grid gap-2 p-4')}>
          <h2 className="text-sm font-semibold">Expenses repaid</h2>
          <ul className="divide-y">
            {slip.reimbursements.map((item, i) => (
              <li key={i} className="flex justify-between gap-3 py-2 text-sm">
                <span>{item.what} · {item.date}</span><span className="tabular-nums">{item.amount}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
