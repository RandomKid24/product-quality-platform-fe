import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { pickDate } from '@/test/pickDate'
import { describe, expect, test } from 'vitest'
import { signedIn } from '@/test/session'
import { open, server, type Answer } from '@/test/server'
import { comments, detail, emptyList, filters, list, meta } from '@/test/tickets'

const crash = list.results[1]!
const saved = (changes: object = {}, status = 200): Answer => [status, { ...crash, warning: null, ...changes }]
const people = { people: [{ id: 1, name: 'Ann Lee', username: 'ann' }, { id: 2, name: 'Dev Rao', username: 'dev' }, { id: 3, name: 'Sam Iyer', username: 'sam' }] }

const app = (more: Record<string, Answer[]> = {}) =>
  server({
    'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET tickets/filters/': [[200, filters]], 'GET tickets/': [[200, list]],
    'GET tickets/people/': [[200, people]], 'GET tickets/1/': [[200, { ...detail, can_delete: true }]], 'GET tickets/1/comments/': [[200, comments]],
    ...more,
  })
const posts = (sent: string[]) => sent.filter((s) => !s.startsWith('GET'))
const click = (role: 'button' | 'menuitem' | 'menuitemcheckbox' | 'link' | 'option' | 'checkbox', name: string | RegExp) =>
  userEvent.click(screen.getByRole(role, { name }))
const onDetail = () => screen.findByRole('heading', { level: 1, name: 'Login page crashes' })

describe('changing a ticket', () => {
  test('status and priority, and the reminder is shown', async () => {
    const api = app({ 'POST tickets/1/status/': [saved({ status: 'resolved', warning: 'Log your time for AUM-001.' })], 'POST tickets/1/priority/': [saved({ priority: 'low' })] })
    open('/tickets/1')
    await onDetail()
    await userEvent.click(await screen.findByRole('button', { name: 'Status: Open' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Resolved' }))
    expect(await screen.findByText('Log your time for AUM-001.')).toBeInTheDocument()
    expect(api.bodyOf('POST tickets/1/status/')).toEqual({ status: 'resolved' })
    await userEvent.click(screen.getByRole('button', { name: 'Priority: Critical' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Low' }))
    await waitFor(() => expect(api.bodyOf('POST tickets/1/priority/')).toEqual({ priority: 'low' }))
    await waitFor(() => expect(api.sent().filter((s) => s === 'GET tickets/1/').length).toBeGreaterThan(1))
  })

  test("shows the server's message when a change is refused", async () => {
    app({ 'POST tickets/1/status/': [[429, { code: 'rate_limited', message: 'Too many changes. Wait a minute.' }]] })
    open('/tickets/1')
    await userEvent.click(await screen.findByRole('button', { name: 'Status: Open' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Closed' }))
    expect(await screen.findByText('Too many changes. Wait a minute.')).toBeInTheDocument()
  })

  test('assignees are chosen from the people list and sent once, as the complete list', async () => {
    const api = app({ 'POST tickets/1/assign/': [saved()] })
    open('/tickets/1')
    await userEvent.click(await screen.findByRole('button', { name: 'Change assignees' }))
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Sam Iyer' }))
    await click('menuitemcheckbox', 'Ann Lee')
    expect(posts(api.sent())).toEqual([])
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(posts(api.sent())).toEqual(['POST tickets/1/assign/']))
    expect(api.bodyOf('POST tickets/1/assign/')).toEqual({ assignees: [2, 3] })
    expect(api.sent()).toContain('GET tickets/people/?product=1')
  })

  test('closing the assignee menu without a change sends nothing', async () => {
    const api = app()
    open('/tickets/1')
    await userEvent.click(await screen.findByRole('button', { name: 'Change assignees' }))
    await screen.findByRole('menuitemcheckbox', { name: 'Sam Iyer' })
    await userEvent.keyboard('{Escape}')
    expect(posts(api.sent())).toEqual([])
  })

  test('the deadline is shown and sent in India time, and can be removed', async () => {
    const api = app({ 'POST tickets/1/deadline/': [saved()] })
    open('/tickets/1')
    const field = await screen.findByLabelText('New deadline')
    expect(field).toHaveAccessibleDescription('25 Nov 2026, 12:11 pm')
    await pickDate(field, '2026-12-01')
    await userEvent.type(screen.getByRole('spinbutton', { name: 'Hour' }), '6')
    await userEvent.type(screen.getByRole('spinbutton', { name: 'Minute' }), '00')
    await userEvent.type(screen.getByRole('spinbutton', { name: 'AM or PM' }), 'p')
    await userEvent.keyboard('{Escape}')
    expect(field).toHaveAccessibleDescription('1 Dec 2026, 6:00 pm')
    await click('button', 'Save deadline')
    await waitFor(() => expect(api.bodyOf('POST tickets/1/deadline/')).toEqual({ deadline: '2026-12-01T18:00' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Remove deadline' })).toBeEnabled())
    await click('button', 'Remove deadline')
    await waitFor(() => expect(posts(api.sent())).toHaveLength(2))
  })

  test('follow sets the value it shows', async () => {
    const api = app({ 'POST tickets/1/follow/': [[200, { following: false, watcher_count: 0 }]] })
    open('/tickets/1')
    await userEvent.click(await screen.findByRole('button', { name: 'Stop following' }))
    await waitFor(() => expect(api.bodyOf('POST tickets/1/follow/')).toEqual({ following: false }))
  })

  test('activity of a new kind is shown like any other', async () => {
    app({ 'GET tickets/1/': [[200, { ...detail, can_delete: false, activity: [{ ...detail.activity[0]!, event_type: 'something_new', title: 'Ticket AUM-001 priority changed to Low' }] }]] })
    open('/tickets/1')
    expect(await screen.findByText('Ticket AUM-001 priority changed to Low')).toBeInTheDocument()
  })
})

describe('comments', () => {
  const box = () => screen.findByRole('textbox', { name: 'Add a comment' })

  test('typing @ suggests people and inserts the username; the comment is posted once', async () => {
    const api = app({ 'POST tickets/1/comments/': [[201, { ...comments.results[0]!, id: 2 }]] })
    open('/tickets/1')
    await userEvent.type(await box(), 'hi @sa')
    await userEvent.click(await screen.findByRole('option', { name: /sam/ }))
    await waitFor(async () => expect(await box()).toHaveValue('hi @sam '))
    await click('button', 'Comment')
    await waitFor(async () => expect(await box()).toHaveValue(''))
    expect(api.bodyOf('POST tickets/1/comments/')).toEqual({ body: 'hi @sam ' })
    expect(posts(api.sent())).toHaveLength(1)
  })

  test('keeps the text when posting fails, and does not send it again by itself', async () => {
    const api = app({ 'POST tickets/1/comments/': [[500, { message: 'Something broke.' }]] })
    open('/tickets/1')
    await userEvent.type(await box(), 'keep me')
    await click('button', 'Comment')
    expect(await screen.findByText('Something broke.')).toBeInTheDocument()
    expect(await box()).toHaveValue('keep me')
    expect(posts(api.sent())).toHaveLength(1)
  })

  test('an empty comment cannot be posted', async () => {
    app()
    open('/tickets/1')
    await userEvent.type(await box(), '   ')
    expect(screen.getByRole('button', { name: 'Comment' })).toBeDisabled()
  })
})

describe('creating and editing', () => {
  test('"New ticket" creates a ticket, shows the warning and opens it', async () => {
    const api = app({ 'POST tickets/': [saved({ id: 1, warning: 'Not assigned (no access to Aurora): vic.' }, 201)] })
    const router = open('/tickets')
    await userEvent.click(await screen.findByRole('link', { name: 'New ticket' }))
    await userEvent.type(await screen.findByLabelText('Title'), 'Export button does nothing')
    await userEvent.type(screen.getByLabelText('Description'), 'Click it.')
    await click('button', 'Create ticket')
    await waitFor(() => expect(router.state.location.pathname).toBe('/tickets/1'))
    expect(await screen.findByText('Not assigned (no access to Aurora): vic.')).toBeInTheDocument()
    expect(api.bodyOf('POST tickets/')).toEqual({
      title: 'Export button does nothing', description: 'Click it.', type: 'bug', priority: 'medium', product: null, assignees: [], deadline: null,
    })
  })

  test('requires a title, and puts server errors on their fields', async () => {
    const api = app({ 'POST tickets/': [[400, { code: 'invalid', message: 'Check the highlighted fields.', fields: { title: ['Too long.'] } }]] })
    open('/tickets/new')
    await userEvent.click(await screen.findByRole('button', { name: 'Create ticket' }))
    expect(await screen.findByText('Enter a title.')).toBeInTheDocument()
    expect(posts(api.sent())).toEqual([])
    await userEvent.type(screen.getByLabelText('Title'), 'x')
    await click('button', 'Create ticket')
    await waitFor(() => expect(screen.getByLabelText('Title')).toHaveAccessibleDescription('Too long.'))
    expect(screen.getByRole('alert')).toHaveTextContent('Check the highlighted fields.')
  })

  test('editing sends only what changed', async () => {
    const api = app({ 'PATCH tickets/1/': [saved()] })
    const router = open('/tickets/1/edit')
    const title = await screen.findByLabelText('Title')
    expect(title).toHaveValue('Login page crashes')
    await userEvent.type(title, ' on Android')
    await click('button', 'Save changes')
    await waitFor(() => expect(router.state.location.pathname).toBe('/tickets/1'))
    expect(api.bodyOf('PATCH tickets/1/')).toEqual({ title: 'Login page crashes on Android' })
  })
})

describe('deleting', () => {
  test('only offered when allowed', async () => {
    app({ 'GET tickets/1/': [[200, { ...detail, can_delete: false }]] })
    open('/tickets/1')
    await onDetail()
    expect(screen.queryByRole('button', { name: 'Delete ticket' })).not.toBeInTheDocument()
  })

  test('cancelling puts the keyboard back on the Delete button', async () => {
    const api = app()
    open('/tickets/1')
    const button = await screen.findByRole('button', { name: 'Delete ticket' })
    await userEvent.click(button)
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(button).toHaveFocus())
    expect(posts(api.sent())).toEqual([])
  })

  test('asks first, deletes, goes back, and does not load the deleted ticket again', async () => {
    const api = app({ 'DELETE tickets/1/': [[204]] })
    const router = open('/tickets/1')
    await userEvent.click(await screen.findByRole('button', { name: 'Delete ticket' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(posts(api.sent())).toEqual([])
    await userEvent.click(dialog.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/tickets'))
    expect(await screen.findByText('AUM-001 was deleted.')).toBeInTheDocument()
    expect(api.sent().slice(api.sent().indexOf('DELETE tickets/1/'))).not.toContain('GET tickets/1/')
  })

  test('deletes the ticked tickets and reports how many were allowed', async () => {
    const api = app({ 'POST tickets/bulk-delete/': [[200, { deleted: 1 }]], 'GET tickets/': [[200, list], [200, emptyList]] })
    open('/tickets')
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Select all tickets on this page' }))
    await click('button', 'Delete 2 tickets')
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('Deleted 1 of 2 tickets.')).toBeInTheDocument()
    expect(api.bodyOf('POST tickets/bulk-delete/')).toEqual({ ids: [2, 1] })
  })

  test('ticking one ticket does not open it', async () => {
    app()
    const router = open('/tickets')
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Select AUM-001' }))
    expect(router.state.location.pathname).toBe('/tickets')
    expect(screen.getByRole('button', { name: 'Delete 1 ticket' })).toBeInTheDocument()
  })
})
