import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { signedIn } from '@/test/session'
import { open, server, type Answer } from '@/test/server'
import { comments, detail, emptyList, filters, list, meta } from '@/test/tickets'

const base = (more: Record<string, Answer[]> = {}) =>
  server({
    'GET session/': [[200, signedIn]],
    'GET meta/': [[200, meta]],
    'GET tickets/filters/': [[200, filters]],
    'GET tickets/': [[200, list]],
    'GET tickets/1/': [[200, detail]],
    'GET tickets/1/comments/': [[200, comments]],
    ...more,
  })
const listCalls = (sent: string[]) => sent.filter((s) => /^GET tickets\/(\?|$)/.test(s))
const row = async (title: string) => (await screen.findByRole('link', { name: title })).closest('tr')!

describe('ticket list', () => {
  test('shows the tickets with their key, labels, product, people and the counts', async () => {
    const api = base()
    open('/tickets')
    const crash = within(await row('Login page crashes'))
    expect(crash.getByText('AUM-001')).toBeInTheDocument()
    expect(await crash.findByText('Open')).toBeInTheDocument()
    expect(crash.getByText('Critical')).toBeInTheDocument()
    expect(crash.getByText('Aurora Mobile')).toBeInTheDocument()
    expect(crash.getByText('Overdue')).toBeInTheDocument()
    expect(crash.getAllByText('Ann Lee, Dev Rao')).toHaveLength(2) // its own column, and under the title on narrow screens
    const billing = within(await row('General question about billing'))
    expect(billing.getByText('No product')).toBeInTheDocument()
    expect(billing.getAllByText('Unassigned')).toHaveLength(2)
    expect(screen.getByText('2 tickets, 1 open')).toBeInTheDocument()
    expect(listCalls(api.sent())).toEqual(['GET tickets/'])
    // Opening a ticket marks it read, so nothing may load it early.
    await userEvent.hover(screen.getByRole('link', { name: 'Login page crashes' }))
    expect(api.sent()).not.toContain('GET tickets/1/')
  })

  test('sends the filters in the address to the server, and only the ones it knows', async () => {
    const api = base()
    open('/tickets?status=open&priority=high&type=bug&product=1&assigned=me&overdue=1&sort=-priority&page=2&per_page=50&q=crash&junk=1')
    await row('Login page crashes')
    expect(listCalls(api.sent())).toEqual(['GET tickets/?q=crash&status=open&priority=high&type=bug&product=1&assigned=me&overdue=1&sort=-priority&page=2&per_page=50'])
    expect(screen.getByRole('searchbox', { name: 'Search tickets' })).toHaveValue('crash')
    // every filter in use shows as a chip that can be removed
    for (const name of ['Status', 'Priority', 'Type', 'Product', 'Assignee', 'Overdue only']) expect(screen.getByRole('button', { name: `Remove ${name} filter` })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /^Assignee: Assigned to me/ })).toBeInTheDocument()
  })

  test('search goes into the address after a pause, goes back to page 1, and a # is encoded', async () => {
    const api = base()
    const router = open('/tickets?page=3&status=open')
    await row('Login page crashes')
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search tickets' }), '#12')
    await waitFor(() => expect(router.state.location.search).toBe('?status=open&q=%2312'))
    await waitFor(() => expect(listCalls(api.sent()).at(-1)).toBe('GET tickets/?q=%2312&status=open'))
    expect(listCalls(api.sent())).toHaveLength(2) // not one request per letter
  })

  test('turning off "Overdue only" removes it from the address', async () => {
    base()
    const router = open('/tickets?overdue=1&page=2')
    await userEvent.click(await screen.findByRole('button', { name: 'Remove Overdue only filter' }))
    expect(router.state.location.search).toBe('')
  })

  test('pages are in the address, and the page number shown is the one the server used', async () => {
    base({ 'GET tickets/': [[200, { ...list, count: 45, page: 3, pages: 3 }]] })
    const router = open('/tickets?page=99')
    expect(await screen.findByRole('button', { name: '3' })).toHaveAttribute('aria-current', 'page')
    await userEvent.click(screen.getByRole('button', { name: 'Previous page' }))
    expect(router.state.location.search).toBe('?page=2')
  })

  test('says there are no tickets yet', async () => {
    base({ 'GET tickets/': [[200, emptyList]] })
    open('/tickets')
    expect(await screen.findByText('No tickets yet')).toBeInTheDocument()
  })

  test('says nothing matches, and clears the filters', async () => {
    base({ 'GET tickets/': [[200, emptyList], [200, list]] })
    const router = open('/tickets?status=closed&per_page=50')
    expect(await screen.findByText('No tickets match')).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear filters' }).at(-1)!) // the one under the message
    expect(router.state.location.search).toBe('?per_page=50')
    expect(await row('Login page crashes')).toBeInTheDocument()
  })

  test("shows the server's message when loading fails, and retries", async () => {
    base({ 'GET tickets/': [[500, { code: 'server_error', message: 'Something broke on the server.' }], [200, list]] })
    open('/tickets')
    expect(await screen.findByText('Something broke on the server.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await row('Login page crashes')).toBeInTheDocument()
  })

  test('shows loading while waiting', async () => {
    base()
    open('/tickets')
    expect(await screen.findByRole('status', { name: 'Loading tickets' })).toBeInTheDocument()
  })

  test('opens a ticket, and the back link keeps the filters', async () => {
    base()
    const router = open('/tickets?status=open')
    await userEvent.click(await screen.findByRole('link', { name: 'Login page crashes' }))
    expect(router.state.location.pathname).toBe('/tickets/1')
    expect(await screen.findByRole('link', { name: 'Back to tickets' })).toHaveAttribute('href', '/tickets?status=open')
  })
})

describe('ticket detail', () => {
  test('shows the ticket, its details and its activity', async () => {
    base()
    open('/tickets/1')
    expect(await screen.findByRole('heading', { level: 1, name: 'Login page crashes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'https://example.com/login' })).toHaveAttribute('rel', 'noopener noreferrer')
    const details = within(screen.getByRole('region', { name: 'Details' }))
    for (const text of ['Aurora Mobile', 'Dev Rao', 'Version 2', 'Error group #1', 'Manual', '1 watcher, including you'])
      expect(details.getByText(text)).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Assignees' })).getByText('Ann Lee, Dev Rao')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Deadline' })).getByText('25 Nov 2026, 12:11 pm')).toBeInTheDocument()
    expect(screen.getByText('Ticket created: Login page crashes')).toBeInTheDocument()
  })

  test('shows comments with the mention highlighted, and never as HTML', async () => {
    base({ 'GET tickets/1/comments/': [[200, { ...comments, results: [{ ...comments.results[0]!, body: '@dev <img src=x onerror=alert(1)>', author: null }] }]] })
    open('/tickets/1')
    const section = await screen.findByRole('region', { name: 'Comments' })
    expect(await within(section).findByText('@dev')).toHaveAttribute('title', 'Dev Rao')
    expect(section).toHaveTextContent('<img src=x onerror=alert(1)>')
    expect(section.querySelector('img')).toBeNull()
    expect(within(section).getByText('Former member')).toBeInTheDocument()
  })

  test('empty parts say so, and a person who left is named', async () => {
    base({
      'GET tickets/1/': [[200, { ...detail, description: '', assignees: [], former_assignees: 'Sam Iyer', deadline: null, is_overdue: false, milestone: null, linked_error_group: null, created_by: null, activity: [] }]],
      'GET tickets/1/comments/': [[200, { results: [], count: 0, page: 1, pages: 1 }]],
    })
    open('/tickets/1')
    expect(await screen.findByText('No description.')).toBeInTheDocument()
    expect(screen.getByText('Unassigned (was Sam Iyer)')).toBeInTheDocument()
    expect(await screen.findByText('No comments yet.')).toBeInTheDocument()
    expect(screen.getByText('No activity yet.')).toBeInTheDocument()
  })

  test('loads more comments when there is another page', async () => {
    const api = base({
      'GET tickets/1/comments/': [[200, { ...comments, count: 101, pages: 2 }]],
      'GET tickets/1/comments/?page=2': [[200, { results: [{ ...comments.results[0]!, id: 101, body: 'The last one', mentions: [] }], count: 101, page: 2, pages: 2 }]],
    })
    open('/tickets/1')
    await userEvent.click(await screen.findByRole('button', { name: 'Show more comments' }))
    expect(await screen.findByText('The last one')).toBeInTheDocument()
    expect(api.sent()).toContain('GET tickets/1/comments/?page=2')
    expect(screen.queryByRole('button', { name: 'Show more comments' })).not.toBeInTheDocument()
  })

  test('a ticket you cannot open says not found', async () => {
    const missing: Answer = [404, { code: 'not_found', message: 'Not found.' }]
    base({ 'GET tickets/9/': [missing], 'GET tickets/9/comments/': [missing] })
    open('/tickets/9')
    expect(await screen.findByText('Ticket not found')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to tickets' })).toBeInTheDocument()
  })

  test('an address that is not a number asks the server for nothing', async () => {
    const api = base()
    open('/tickets/filters')
    expect(await screen.findByText('Ticket not found')).toBeInTheDocument()
    expect(api.sent().filter((s) => !/notifications|badges|version/.test(s))).toEqual(['GET session/']) // the bell, the menu's counts and the version are the shell's
  })
})
