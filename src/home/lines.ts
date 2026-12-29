import type { HomeData } from '@/api/home'
import { formatDate } from '@/lib/format'
import type { Period } from './period'

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Sentences about this person's own day. Every figure is the server's, from `home/`. */
export function dayLines({ attendance: a, my_ticket_count: tickets, due_soon, error_pulse: errors, dsr_today: dsr, pending_leave, admin }: HomeData): string[] {
  const overdue = due_soon.filter((t) => t.is_overdue).length
  const next = due_soon.find((t) => !t.is_overdue && t.deadline)
  const lines: (string | false | null | undefined)[] = [
    a.on_leave_today ? 'You are on leave today. This page can manage without you.'
      : a.holiday ? `Today is a holiday: ${a.holiday}. Enjoy the day off.`
      : a.is_weekly_off && 'It is your weekly off. This can probably wait.',
    overdue > 0 && `${count(overdue, 'ticket is', 'tickets are')} past the due date. Start there.`,
    next && `Next one due: ${next.key} on ${formatDate(next.deadline!)}.`,
    tickets > 0 ? `${count(tickets, 'open ticket has', 'open tickets have')} your name on ${tickets === 1 ? 'it' : 'them'}.` : 'No open tickets for you. Enjoy the quiet.',
    errors.regressed > 0 && `${count(errors.regressed, 'error', 'errors')} came back after a fix. Worth a second look.`,
    errors.week === 0 ? 'No errors this week. Suspiciously peaceful.' : `${count(errors.week, 'error', 'errors')} reported this week.`,
    a.on_time_streak >= 2 && `${a.on_time_streak} days on time in a row. Keep it going.`,
    a.early_line,
    // The server's own words for how much is logged and out of what.
    !a.on_leave_today && !a.is_weekly_off && !a.holiday && `Your DSR today: ${dsr.logged} of ${dsr.basis}.`,
    pending_leave > 0 && `${count(pending_leave, 'leave request of yours is', 'leave requests of yours are')} waiting for an answer.`,
    admin && admin.approvals.count > 0 && `${count(admin.approvals.count, 'request is', 'requests are')} waiting for your yes or no.`,
    admin && admin.team_today.counts.working > 0 && `${count(admin.team_today.counts.working, 'person is', 'people are')} working right now.`,
  ]
  return lines.filter((line): line is string => !!line)
}

/** The day's facts and the server's greetings, taking turns. `roll` (0 to 1) picks where the greetings start, so each visit differs. */
export function heroLines(data: HomeData, period: Period, roll: number): string[] {
  const facts = dayLines(data)
  const all = data.greetings[period].filter(Boolean)
  const from = Math.floor(roll * all.length)
  const greetings = [...all.slice(from), ...all.slice(0, from)].slice(0, Math.max(3, facts.length))
  return Array.from({ length: Math.max(facts.length, greetings.length) }, (_, i) => [facts[i], greetings[i]]).flat().filter((line): line is string => !!line)
}
