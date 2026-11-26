import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { signedIn } from '@/test/session'
import { open, server, type Answer } from '@/test/server'
import { emptyList, filters, list, meta } from '@/test/tickets'

const [billing, crash] = list.results
// The app writes the settings in a fixed order: q, status, then the rest.
const column = (status: string, query = '') => {
  const parts = query.split('&').filter(Boolean)
  const q = parts.filter((p) => p.startsWith('q='))
  return `GET tickets/?${[...q, `status=${status}`, ...parts.filter((p) => !p.startsWith('q=')), 'per_page=20'].join('&')}`
}
const STATUSES = meta.ticket_statuses.map((s) => s.value)

/** One answer per column. By default "open" holds the crash, "resolved" the billing question, the rest are empty. */
function board(query = '', more: Record<string, Answer[]> = {}) {
  const answers: Record<string, Answer[]> = { 'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET tickets/filters/': [[200, filters]] }
  for (const status of STATUSES) answers[column(status, query)] = [[200, emptyList]]
  answers[column('open', query)] = [[200, { results: [crash], count: 23, open_count: 23, page: 1, pages: 2 }]]
  answers[column('resolved', query)] = [[200, { results: [billing], count: 1, open_count: 0, page: 1, pages: 1 }]]
  return server({ ...answers, ...more })
}
const region = (name: string) => screen.findByRole('region', { name })

describe('ticket board', () => {
  test('has one column for each status, in order, with its tickets, and totals', async () => {
    const api = board()
    open('/tickets/board')
    const openColumn = within(await region('Open'))
    expect(await openColumn.findByRole('link', { name: 'Login page crashes' })).toHaveAttribute('href', '/tickets/1')
    expect(openColumn.getByText('23')).toBeInTheDocument()
    expect(openColumn.getByText('AUM-001')).toBeInTheDocument()
    expect(openColumn.getByText('Critical')).toBeInTheDocument()
    expect(openColumn.getByText('Aurora Mobile')).toBeInTheDocument()
    expect(openColumn.getByText('Ann Lee, Dev Rao')).toBeInTheDocument()
    expect(openColumn.getByText('Overdue, due 25 Nov 2026')).toBeInTheDocument()
    expect(within(await region('Closed')).getByText('No tickets')).toBeInTheDocument()
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-label')).filter(Boolean))
      .toEqual(['Open', 'Assigned', 'In Progress', 'Testing', 'Resolved', 'Closed'])
    expect(screen.getByText('24 tickets, 23 open')).toBeInTheDocument()
    expect(api.sent().filter((s) => s.startsWith('GET tickets/?'))).toHaveLength(6)
    expect(api.sent()).not.toContain('GET tickets/1/') // nothing is opened early
  })

  test('a long column links to the rest in the list', async () => {
    board('priority=high&')
    const router = open('/tickets/board?priority=high')
    await userEvent.click(await within(await region('Open')).findByRole('link', { name: 'See all 23 in the list' }))
    expect(router.state.location.pathname + router.state.location.search).toBe('/tickets?priority=high&status=open')
  })

  test('uses the same filters as the list, without a status filter', async () => {
    const api = board('q=crash&product=1&sort=-priority&')
    open('/tickets/board?q=crash&product=1&sort=-priority&status=closed&page=3&per_page=100')
    await within(await region('Open')).findByRole('link', { name: 'Login page crashes' })
    expect(api.sent()).toContain(column('closed', 'q=crash&product=1&sort=-priority&'))
    expect(screen.queryByRole('combobox', { name: 'Status' })).not.toBeInTheDocument()
    expect(await screen.findByRole('combobox', { name: 'Priority' })).toBeInTheDocument()
  })

  test('switching between list and board keeps the filters', async () => {
    board('priority=high&', { 'GET tickets/?priority=high': [[200, list]] })
    open('/tickets?priority=high&page=2')
    const views = within(await screen.findByRole('navigation', { name: 'View' }))
    expect(views.getByRole('link', { name: 'List' })).toHaveAttribute('aria-current', 'page')
    expect(views.getByRole('link', { name: 'Board' })).toHaveAttribute('href', '/tickets/board?priority=high')
  })

  test('back from a ticket returns to the board', async () => {
    board('', { 'GET tickets/1/': [[404, { code: 'not_found', message: 'Not found.' }]] })
    const router = open('/tickets/board')
    await userEvent.click(await screen.findByRole('link', { name: 'Login page crashes' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/tickets/1'))
    expect(screen.getByRole('link', { name: 'Back to tickets' })).toHaveAttribute('href', '/tickets/board')
  })

  test('one column that fails can be retried on its own', async () => {
    board('', { [column('testing')]: [[500, { message: 'Something broke.' }], [200, emptyList]] })
    open('/tickets/board')
    const testing = within(await region('Testing'))
    expect(await testing.findByText('Something broke.')).toBeInTheDocument()
    await userEvent.click(testing.getByRole('button', { name: 'Try again' }))
    expect(await testing.findByText('No tickets')).toBeInTheDocument()
  })

  test('says when nothing matches', async () => {
    const answers: Record<string, Answer[]> = {}
    for (const status of STATUSES) answers[column(status, 'q=zzz&')] = [[200, emptyList]]
    board('q=zzz&', answers)
    open('/tickets/board?q=zzz')
    expect(await screen.findByText('No tickets match')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Open' })).not.toBeInTheDocument()
  })

  test('has no way to move a card yet', async () => {
    board()
    open('/tickets/board')
    const link = await screen.findByRole('link', { name: 'Login page crashes' })
    expect(link.closest('li')).not.toHaveAttribute('draggable')
  })
})
