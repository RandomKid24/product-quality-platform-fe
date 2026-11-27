import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import * as b from '@/test/batch10'
import { sheet } from '@/test/dsr'
import { home } from '@/test/home'
import { noNotices } from '@/test/inbox'
import { open, server, type Answer } from '@/test/server'
import { permissionsFor, signedIn } from '@/test/session'
import { list, meta } from '@/test/tickets'

const badges = { open_tickets: 4, open_errors: 0, unread_notifications: 120, pending_corrections: 2, new_leads: 0 }
const nobody = { ...signedIn, company: { ...signedIn.company, role: 'viewer' as const }, permissions: permissionsFor('viewer') }
const app = (more: Record<string, Answer[]> = {}) =>
  server({
    'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET badges/': [[200, badges]], 'GET notifications/': [[200, noNotices]],
    'GET tickets/': [[200, list]], 'GET tickets/filters/': [[200, { products: [], assignees: [] }]], ...more,
  })
const menu = async () => within(await screen.findByRole('navigation', { name: 'Main' }))

describe('the menu', () => {
  test('shows only what the permissions allow, whatever the role is called', async () => {
    app({ 'GET session/': [[200, { ...nobody, permissions: { ...permissionsFor('viewer'), approve_leave: true } }]] })
    open('/tickets')
    const nav = await menu()
    await userEvent.click(nav.getByRole('button', { name: /^People/ }))
    expect(nav.getByRole('link', { name: 'Leave approvals' })).toBeInTheDocument()
    expect(nav.queryByRole('link', { name: 'Team attendance' })).not.toBeInTheDocument()
    expect(nav.queryByRole('button', { name: /^Money/ })).not.toBeInTheDocument()
    expect(nav.queryByRole('button', { name: /^System/ })).not.toBeInTheDocument()
    // With no System group, Automation stays where everyone finds it.
    expect(nav.getByRole('link', { name: 'Automation' })).toBeInTheDocument()
  })

  test('shows the server’s counts, and nothing for zero', async () => {
    const api = app()
    open('/tickets')
    const nav = await menu()
    expect(await nav.findByRole('link', { name: /^Tickets\s*, 4 unread$/ })).toBeInTheDocument()
    expect(nav.getByRole('link', { name: /^Notifications\s*, 120 unread$/ })).toHaveTextContent('99+')
    expect(nav.getByRole('link', { name: 'Errors' })).toBeInTheDocument()
    // A closed group says something is waiting inside.
    expect(nav.getByRole('button', { name: /People.*something new inside/ })).toBeInTheDocument()
    const asked = () => api.sent().filter((s) => s === 'GET badges/').length
    const before = asked()
    await userEvent.click(nav.getByRole('link', { name: 'Products' }))
    await waitFor(() => expect(asked()).toBeGreaterThan(before))
  })

  test('a screen the permissions do not allow asks the server for nothing', async () => {
    const api = app({ 'GET session/': [[200, nobody]] })
    open('/audit')
    expect(await screen.findByText('Only people who may view the audit log can open this.')).toBeInTheDocument()
    expect(api.sent().filter((s) => s.startsWith('GET audit/'))).toEqual([])
  })
})

describe('mark as read', () => {
  test('marks the ticked tickets and loads the list again', async () => {
    const api = app({ 'POST notifications/mark-read/': [[200, { marked: 1, badges }]] })
    open('/tickets')
    const rows = await screen.findAllByRole('checkbox', { name: /^Select (?!all)/ })
    expect(screen.getAllByText('Unread')).toHaveLength(1)
    await userEvent.click(rows[0]!)
    const lists = () => api.sent().filter((s) => s === 'GET tickets/').length
    const before = lists()
    await userEvent.click(screen.getByRole('button', { name: 'Mark as read' }))
    await waitFor(() => expect(api.bodyOf('POST notifications/mark-read/')).toEqual({ kind: 'ticket', ids: [list.results[0]!.id] }))
    await waitFor(() => expect(lists()).toBeGreaterThan(before))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Mark as read' })).not.toBeInTheDocument())
  })
})

describe('API help', () => {
  const docs = {
    base_url: 'https://api.example.test', sdk_check: 'curl <check>', can_manage_keys: false,
    sdk_guide: [{ key: 'django', label: 'Django', lang: 'python', install: 'pip install x', steps: [{ title: 'Add it', lang: 'python', code: '<script>alert(1)</script>' }] }],
    endpoints: [{ key: 'errors', title: 'Report an error', method: 'POST', path: '/api/errors/', summary: '<img src=x>', notes: [], response: '{"ok": true}', snippets: { curl: 'curl -X POST', python: 'requests.post()' }, fields: [{ name: 'message', type: 'string', required: true, limits: '', note: '' }] }],
    error_codes: [{ code: '401', text: 'Bad key' }],
  }

  test('shows the server’s text and code as text, and asks for no keys when it may not', async () => {
    const api = app({ 'GET products/3/': [[200, b.product]], 'GET products/3/api-docs/': [[200, docs]] })
    open('/products/3/api-docs')
    expect(await screen.findByText('<script>alert(1)</script>')).toBeInTheDocument()
    expect(screen.getByText('<img src=x>')).toBeInTheDocument()
    expect(document.querySelector('main script, main img')).toBeNull()
    expect(screen.getByText('curl -X POST')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'python' }))
    expect(screen.getByText('requests.post()')).toBeInTheDocument()
    expect(api.sent()).not.toContain('GET products/3/api-keys/')
  })

  test('lists the keys when the server says this person manages them', async () => {
    app({ 'GET products/3/': [[200, b.product]], 'GET products/3/api-docs/': [[200, { ...docs, can_manage_keys: true }]], 'GET products/3/api-keys/': [[200, { results: [b.apiKey] }]] })
    open('/products/3/api-docs')
    expect(await screen.findByText(b.apiKey.name)).toBeInTheDocument()
  })
})

describe('product tabs', () => {
  test('surveys and rules ask for this product only', async () => {
    const empty = { results: [], count: 0, page: 1, pages: 1, recent_logs: [] }
    const api = app({ 'GET products/3/': [[200, b.product]], 'GET feedback/': [[200, empty]], 'GET automation/rules/': [[200, empty]] })
    open('/products/3/surveys')
    expect(await screen.findByText('No surveys yet')).toBeInTheDocument()
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Product pages' })).getByRole('link', { name: 'Automation' }))
    expect(await screen.findByText('No rules yet')).toBeInTheDocument()
    expect(api.sent()).toContain('GET feedback/?product=3')
    expect(api.sent()).toContain('GET automation/rules/?product=3')
    expect(screen.queryByText('Recent activity')).not.toBeInTheDocument()
  })
})

describe('home and DSR', () => {
  test('shows today’s line and asks for a different one', async () => {
    const api = app({ 'GET home/': [[200, home]], 'GET todos/': [[200, { results: [] }]], 'GET home/quote/': [[200, { quote: 'Rest is part of the job.' }]] })
    open('/home')
    expect(await screen.findByText(home.quote)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show another line' }))
    expect(await screen.findByText('Rest is part of the job.')).toBeInTheDocument()
    expect(api.sent()).toContain(`GET home/quote/?current=${encodeURIComponent(home.quote)}`)
  })

  test('copies the server’s summary exactly', async () => {
    const user = userEvent.setup()
    const write = vi.spyOn(navigator.clipboard, 'writeText')
    app({ 'GET dsr/': [[200, sheet]], 'GET dsr/suggestions/': [[200, { suggestions: [] }]] })
    open('/dsr')
    await user.click(await screen.findByRole('button', { name: 'Copy summary' }))
    expect(write).toHaveBeenCalledWith(sheet.summary_text)
    expect(await screen.findByText('Summary copied.')).toBeInTheDocument()
  })
})
