import type { ReactNode } from 'react'
import { ClockIcon, TicketIcon, TriangleAlertIcon, UserPlusIcon } from '@/components/ui/icons'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { cn } from '@/lib/utils'

// Layout and wording follow the CRM's sign-in page (templates/accounts/login.html).
const POINTS = [
  { Icon: TriangleAlertIcon, title: 'Errors', text: 'Grouped by fingerprint, ranked by volume.' },
  { Icon: TicketIcon, title: 'Tickets', text: 'Raised by hand or by rule, tied to the product.' },
  { Icon: ClockIcon, title: 'Time', text: 'Attendance, leave and payroll from the same records.' },
]

function Brand({ className }: { className?: string }) {
  return (
    <p className={cn('flex items-center gap-3 text-base font-semibold', className)}>
      {/* brand/svg/mark: a ring, an inner ring and a Q tail */}
      <svg viewBox="4 4 25 25" className="size-8 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
        <circle cx="16" cy="16" r="9" />
        <circle cx="16" cy="16" r="3.6" />
        <path d="M19.5 19.5L26 26" />
      </svg>
      PQ Platform
    </p>
  )
}

export function LoginLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh nav:grid-cols-2">
      <aside className="hidden flex-col gap-10 bg-brand-panel px-10 py-10 text-on-brand nav:flex min-[1280px]:px-24">
        <Brand />
        <div className="my-auto grid gap-4">
          <p className="text-4xl font-semibold tracking-tight">One workspace.</p>
          <p className="max-w-md text-base text-on-brand-muted">
            Errors, tickets, feedback, attendance and payroll, kept per product.
          </p>
        </div>
        <ul className="border-b border-brand-line">
          {POINTS.map(({ Icon, title, text }) => (
            <li key={title} className="flex gap-3 border-t border-brand-line py-4">
              <Icon className="mt-0.5 size-4 shrink-0 text-on-brand-muted" />
              <div className="grid gap-1 text-sm">
                <p className="font-semibold">{title}</p>
                <p className="text-on-brand-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </aside>

      <main className="relative flex flex-col items-center justify-center gap-6 px-4 py-16">
        <div className="absolute top-4 right-4"><ThemeToggle /></div>
        <Brand className="text-primary nav:hidden" />
        <div className="grid w-full max-w-md gap-6 rounded-xl border bg-card p-6 shadow-md sm:p-8">
          {children}
          <p className="flex gap-2 border-t pt-4 text-[13px] text-muted-foreground">
            <UserPlusIcon className="mt-0.5 size-4 shrink-0" />
            Need an account? Ask your workspace owner to invite you.
          </p>
        </div>
      </main>
    </div>
  )
}
