import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const LONG = new Intl.DateTimeFormat('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const MONTH = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' })

/** In an open befui calendar, goes to the month of "YYYY-MM-DD" and presses that day. */
export async function pickDay(day: string) {
  const wanted = new Date(`${day}T00:00`)
  for (let step = 0; step < 120; step++) {
    const found = screen.queryByRole('button', { name: LONG.format(wanted) })
    // The neighbouring months' days are on show too: go on until the month itself is.
    const shown = new Date(`1 ${screen.getByText(/^[A-Z][a-z]+ \d{4}$/, { selector: '[aria-live]' }).textContent}`)
    if (found && MONTH.format(shown) === MONTH.format(wanted)) return userEvent.click(found)
    await userEvent.click(screen.getByRole('button', { name: shown < wanted ? 'Next month' : 'Previous month' }))
  }
  throw new Error(`No ${day} in the calendar`)
}

/** Opens a date field and picks a day. */
export async function pickDate(field: HTMLElement, day: string) {
  await userEvent.click(field)
  await pickDay(day)
}
