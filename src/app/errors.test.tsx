import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { converted, errorDetail, errorList, moreOccurrences, noErrors, occurrences } from '@/test/errors'
import { permissionsFor, signedIn } from '@/test/session'
import { open, server, type Answer } from '@/test/server'
import { filters, meta } from '@/test/tickets'

const asRole = (role: string) => ({ ...signedIn, company: { ...signedIn.company, role }, permissions: permissionsFor(role) })
const app = (more: Record<string, Answer[]> = {}, role = 'owner') =>
  server({
    'GET session/': [[200, asRole(role)]], 'GET meta/': [[200, meta]], 'GET tickets/filters/': [[200, filters]],
    'GET errors/': [[200, errorList]], 'GET errors/7/': [[200, errorDetail]],
    'GET errors/7/occurrences/': [[200, occurrences]], 'GET errors/7/occurrences/?page=2': [[200, moreOccurrences]],
    ...more,
  })
const posts = (sent: string[]) => sent.filter((s) => !s.startsWith('GET'))
const heading = () => screen.findByRole('heading', { level: 1, name: errorDetail.title })

describe('error list', () => {
  test('shows each error, and never asks for one before it is opened', async () => {
    const api = app()
    open('/errors')
    const link = await screen.findByRole('link', { name: errorDetail.title })
    await userEvent.hover(link)
    expect(screen.getByText('2 errors, 1 open')).toBeInTheDocument()
    expect(screen.getByText('Came back')).toBeInTheDocument()
    expect(screen.getByText('New in this release')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveTextContent('Errors')
    expect(api.sent().filter((s) => /errors\/\d/.test(s))).toEqual([])
  })

  test('keeps filters, sort and page in the address, and asks the server with them', async () => {
    const api = app()
    const router = open('/errors?status=open&severity=critical&product=1&regressed=1&sort=-count&page=2&q=type&nonsense=1')
    await screen.findByRole('link', { name: errorDetail.title })
    expect(api.sent()).toContain('GET errors/?q=type&status=open&severity=critical&product=1&regressed=1&sort=-count&page=2')
    await userEvent.click(screen.getByRole('button', { name: /^Remove Came back after a fix .*filter$/ }))
    await waitFor(() => expect(router.state.location.search).not.toContain('regressed'))
    expect(router.state.location.search).not.toContain('page=')
  })

  test('adds a filter from the menu, changes it from its chip, and keeps focus when it is removed', async () => {
    app()
    const router = open('/errors?page=2')
    await screen.findByRole('link', { name: errorDetail.title })
    await userEvent.click(screen.getByRole('button', { name: 'Add filter' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Severity' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Critical' }))
    await waitFor(() => expect(router.state.location.search).toBe('?severity=critical'))
    await userEvent.click(screen.getByRole('button', { name: /^Severity: Critical/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'High' }))
    await waitFor(() => expect(router.state.location.search).toBe('?severity=high'))
    await userEvent.click(screen.getByRole('button', { name: 'Remove Severity filter' }))
    await waitFor(() => expect(router.state.location.search).toBe(''))
    expect(screen.getByRole('button', { name: 'Add filter' })).toHaveFocus()
  })

  test('has an empty state that clears the filters', async () => {
    app({ 'GET errors/': [[200, noErrors]] })
    const router = open('/errors?status=ignored')
    expect(await screen.findByText('No errors match')).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear filters' }).at(-1)!)
    await waitFor(() => expect(router.state.location.search).toBe(''))
  })

  test("shows the server's message when the list fails", async () => {
    app({ 'GET errors/': [[429, { code: 'rate_limited', message: 'Too many requests. Wait a moment and try again.' }]] })
    open('/errors')
    expect(await screen.findByText('Too many requests. Wait a moment and try again.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Try again/ })).toBeInTheDocument()
  })

  test('403 shows the no access screen', async () => {
    app({ 'GET errors/': [[403, { code: 'no_company', message: 'Choose a company first.' }]] })
    open('/errors')
    expect(await screen.findByRole('heading', { name: 'No access' })).toBeInTheDocument()
  })
})

describe('error detail', () => {
  test('shows the facts, chart, releases, linked tickets and occurrences as plain text', async () => {
    app()
    open('/errors/7')
    await heading()
    expect(screen.getByText('abc123')).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Occurrences per day' })).toBeInTheDocument()
    expect(screen.getByText('2.3.1')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Login page crashes' })).toHaveAttribute('href', '/tickets/1')
    const section = await screen.findByRole('region', { name: /Occurrences \(2\)/ })
    expect(section).toHaveTextContent('<img src=x onerror=alert(1)>')
    expect(section).toHaveTextContent('javascript:alert(1)')
    expect(section.querySelector('img, a')).toBeNull()
    await userEvent.click(within(section).getByRole('button', { name: /Show older occurrences/ }))
    expect(await within(section).findByText(/No stack trace/)).toBeInTheDocument()
  })

  test('a missing error says so', async () => {
    app({ 'GET errors/7/': [[404, { code: 'not_found', message: 'Not found.' }]] })
    open('/errors/7')
    expect(await screen.findByText('Error not found')).toBeInTheDocument()
  })

  test('the back link keeps the list filters', async () => {
    app()
    const router = open('/errors?status=open')
    await userEvent.click(await screen.findByRole('link', { name: errorDetail.title }))
    expect(router.state.location.pathname).toBe('/errors/7')
    expect(await screen.findByRole('link', { name: 'Back to errors' })).toHaveAttribute('href', '/errors?status=open')
  })

  test('a new page starts at the top of the scrolling area', async () => {
    app()
    open('/errors')
    const link = await screen.findByRole('link', { name: errorDetail.title })
    const main = screen.getByRole('main')
    // jsdom has no layout, so it forgets scrollTop unless it is a plain value.
    Object.defineProperty(main, 'scrollTop', { value: 700, writable: true })
    await userEvent.click(link)
    expect(main.scrollTop).toBe(0)
  })

  test.each([
    ['Resolve', 'resolve'],
    ['Ignore', 'ignore'],
  ])('%s uses its own endpoint', async (button, path) => {
    const api = app({ [`POST errors/7/${path}/`]: [[200, errorList.results[0]]] })
    open('/errors/7')
    await userEvent.click(await screen.findByRole('button', { name: button }))
    await waitFor(() => expect(posts(api.sent())).toEqual([`POST errors/7/${path}/`]))
  })

  test('the status menu uses status/ and leaves resolve and ignore to their buttons', async () => {
    const api = app({ 'POST errors/7/status/': [[200, errorList.results[0]]] })
    open('/errors/7')
    await userEvent.click(await screen.findByRole('button', { name: 'Status: Open' }))
    expect((await screen.findAllByRole('menuitem')).map((i) => i.textContent)).toEqual(['Investigating'])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Investigating' }))
    await waitFor(() => expect(api.bodyOf('POST errors/7/status/')).toEqual({ status: 'investigating' }))
  })

  test('creating a ticket sends one request even on a double click, then links to the ticket', async () => {
    const api = app({ 'POST errors/7/convert-to-ticket/': [[201, converted]] })
    const router = open('/errors/7')
    await userEvent.dblClick(await screen.findByRole('button', { name: 'Create another ticket' }))
    expect(await screen.findByRole('link', { name: /Open AUM-042/ })).toHaveAttribute('href', '/tickets/42')
    expect(posts(api.sent())).toEqual(['POST errors/7/convert-to-ticket/'])
    expect(api.sent()).not.toContain('GET tickets/42/')
    expect(router.state.location.pathname).toBe('/errors/7')
  })

  test('creating a ticket is disabled while it runs', async () => {
    app({ 'POST errors/7/convert-to-ticket/': [[201, converted]] })
    open('/errors/7')
    const button = await screen.findByRole('button', { name: 'Create another ticket' })
    const answer = vi.mocked(fetch).getMockImplementation()!
    vi.mocked(fetch).mockImplementation((url, init) => (init?.method === 'POST' ? new Promise(() => {}) : answer(url, init)))
    await userEvent.click(button)
    await waitFor(() => expect(button).toBeDisabled())
  })

  test('a failed ticket creation is not sent again by itself', async () => {
    const api = app({ 'POST errors/7/convert-to-ticket/': [[500, { message: 'Something broke.' }]] })
    open('/errors/7')
    await userEvent.click(await screen.findByRole('button', { name: 'Create another ticket' }))
    expect(await screen.findByText('Something broke.')).toBeInTheDocument()
    expect(posts(api.sent())).toHaveLength(1)
  })

  test('the button says "Create ticket" when none is linked yet', async () => {
    app({ 'GET errors/7/': [[200, { ...errorDetail, linked_tickets: [] }]] })
    open('/errors/7')
    expect(await screen.findByRole('button', { name: 'Create ticket' })).toBeEnabled()
    expect(screen.getByText('No linked tickets.')).toBeInTheDocument()
  })

  test.each(['developer', 'support', 'viewer'])('a %s has no delete button', async (role) => {
    app({}, role)
    open('/errors/7')
    await heading()
    expect(screen.queryByRole('button', { name: 'Delete error' })).not.toBeInTheDocument()
  })

  test('an admin is asked first, then it is deleted and not loaded again', async () => {
    const api = app({ 'DELETE errors/7/': [[204]] }, 'admin')
    const router = open('/errors/7')
    await userEvent.click(await screen.findByRole('button', { name: 'Delete error' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(posts(api.sent())).toEqual([])
    await userEvent.click(dialog.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/errors'))
    expect(await screen.findByText('Error deleted.')).toBeInTheDocument()
    expect(api.sent().slice(api.sent().indexOf('DELETE errors/7/'))).not.toContain('GET errors/7/')
  })
})
