import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { pickDate } from '@/test/pickDate'
import { describe, expect, test } from 'vitest'
import { signedIn } from '@/test/session'
import { open, server, type Answer } from '@/test/server'
import { finished, late, noTodos, todos } from '@/test/todos'

const app = (more: Record<string, Answer[]> = {}) =>
  server({ 'GET session/': [[200, signedIn]], 'GET todos/': [[200, todos]], ...more })
const posts = (sent: string[]) => sent.filter((s) => !s.startsWith('GET'))
const card = async () => within(await screen.findByRole('region', { name: 'To-dos' }))
const rows = async () => (await card()).findAllByRole('listitem')
const tick = async (text: string) => userEvent.click(await (await card()).findByRole('checkbox', { name: `Done: ${text}` }))

describe('to-dos on home', () => {
  test('keeps the order the server sends, and shows text as plain text', async () => {
    app()
    open('/home')
    const items = await rows()
    expect(items.map((i) => within(i).getByRole('checkbox').getAttribute('aria-label'))).toEqual([
      `Done: ${late.text}`, 'Done: Tidy the backlog', 'Done: Call the client',
    ])
    expect(items[0]).toHaveTextContent('Send the <b>report</b>')
    expect(items[0]!.querySelector('b')).toBeNull()
    expect(items[0]).toHaveTextContent('High')
    expect(items[0]).toHaveTextContent('Overdue, due 14 Oct 2026')
    expect(items[2]).toHaveTextContent('Time: 1.50 hours')
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveTextContent('Home')
  })

  test('has an empty state', async () => {
    app({ 'GET todos/': [[200, noTodos]] })
    open('/home')
    expect(await screen.findByText('No to-dos yet')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Clear done' })).not.toBeInTheDocument()
  })

  test('shows the server message and a retry when it fails', async () => {
    app({ 'GET todos/': [[429, { code: 'rate_limited', message: 'Too many requests.' }], [200, todos]] })
    open('/home')
    expect(await screen.findByText('Too many requests.')).toBeInTheDocument()
    await userEvent.click((await card()).getByRole('button', { name: /Try again/ })) // Home has its own
    expect(await rows()).toHaveLength(3)
  })

  test('403 shows the no access screen', async () => {
    app({ 'GET todos/': [[403, { code: 'no_company', message: 'Choose a company first.' }]] })
    open('/home')
    expect(await screen.findByRole('heading', { name: 'No access' })).toBeInTheDocument()
  })

  test('adds a to-do with the chosen priority and day, then empties the box', async () => {
    const api = app({ 'POST todos/': [[201, late]] })
    open('/home')
    const input = (await card()).getByLabelText('New to-do')
    await userEvent.type(input, '  Book a room  ')
    await pickDate((await card()).getByLabelText('Due'), '2026-12-01')
    await userEvent.click((await card()).getByRole('button', { name: 'Add' }))
    await waitFor(() => expect(api.bodyOf('POST todos/')).toEqual({ text: 'Book a room', priority: 2, due: '2026-12-01' }))
    await waitFor(() => expect(input).toHaveValue(''))
    expect(posts(api.sent())).toHaveLength(1)
  })

  test('does not send an empty to-do, and leaves the day out when none is picked', async () => {
    const api = app({ 'POST todos/': [[201, late]] })
    open('/home')
    await userEvent.click((await card()).getByRole('button', { name: 'Add' }))
    expect(await screen.findByText('Write what you need to do.')).toBeInTheDocument()
    expect(posts(api.sent())).toEqual([])
    await userEvent.type((await card()).getByLabelText('New to-do'), 'Call back{Enter}')
    await waitFor(() => expect(api.bodyOf('POST todos/')).toEqual({ text: 'Call back', priority: 2 }))
  })

  test("shows the server's field error next to the box and keeps what was typed", async () => {
    app({ 'POST todos/': [[400, { code: 'invalid', message: 'Check the form.', fields: { text: ['Too long.'] } }]] })
    open('/home')
    const input = (await card()).getByLabelText('New to-do')
    await userEvent.type(input, 'Something{Enter}')
    expect(await screen.findByText('Too long.')).toBeInTheDocument()
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveValue('Something')
  })

  test('ticking asks for the time first, filled with the suggestion', async () => {
    const api = app({ 'POST todos/1/done/': [[200, late]] })
    open('/home')
    await tick(late.text)
    const time = (await card()).getByLabelText('Time spent')
    expect(time).toHaveValue('45m')
    expect(time).toHaveFocus()
    expect(posts(api.sent())).toEqual([])
    await userEvent.clear(time)
    await userEvent.type(time, '1h 30m')
    await userEvent.click((await card()).getByRole('button', { name: 'Mark done' }))
    await waitFor(() => expect(api.bodyOf('POST todos/1/done/')).toEqual({ done: true, hours: '1h 30m' }))
  })

  test('the time can be cleared', async () => {
    const api = app({ 'POST todos/1/done/': [[200, late]] })
    open('/home')
    await tick(late.text)
    await userEvent.clear((await card()).getByLabelText('Time spent'))
    await userEvent.click((await card()).getByRole('button', { name: 'Mark done' }))
    await waitFor(() => expect(api.bodyOf('POST todos/1/done/')).toEqual({ done: true, hours: '' }))
  })

  test.each([
    ['Cancel', async () => userEvent.click((await card()).getByRole('button', { name: 'Cancel' }))],
    ['Escape', async () => userEvent.keyboard('{Escape}')],
  ])('%s closes the time box, sends nothing and goes back to the checkbox', async (_, close) => {
    const api = app()
    open('/home')
    await tick(late.text)
    await close()
    expect((await card()).queryByLabelText('Time spent')).not.toBeInTheDocument()
    expect((await card()).getByRole('checkbox', { name: `Done: ${late.text}` })).toHaveFocus()
    expect(posts(api.sent())).toEqual([])
  })

  test('a time the server cannot read is explained next to the box', async () => {
    app({ 'POST todos/1/done/': [[400, { code: 'invalid', message: 'Use between 0 and 24 hours.', fields: { hours: ['Use between 0 and 24 hours.'] } }]] })
    open('/home')
    await tick(late.text)
    await userEvent.click((await card()).getByRole('button', { name: 'Mark done' }))
    expect(await screen.findByText('Use between 0 and 24 hours.')).toBeInTheDocument()
    expect((await card()).getByLabelText('Time spent')).toHaveAttribute('aria-invalid', 'true')
  })

  test('unticking sends done false straight away', async () => {
    const api = app({ 'POST todos/3/done/': [[200, { ...finished, done: false }]] })
    open('/home')
    await tick(finished.text)
    await waitFor(() => expect(api.bodyOf('POST todos/3/done/')).toEqual({ done: false }))
  })

  test.each([
    ['finishing', late, [late.text, 'Mark done']],
    ['reopening', finished, [finished.text]],
  ])('keyboard focus stays on the checkbox after %s', async (_, todo, [text, button]) => {
    app({
      'GET todos/': [[200, todos], [200, { todos: todos.todos.map((t) => (t.id === todo.id ? { ...t, done: !t.done } : t)) }]],
      [`POST todos/${todo.id}/done/`]: [[200, todo]],
    })
    open('/home')
    await tick(text!)
    if (button) await userEvent.click((await card()).getByRole('button', { name: button }))
    const checkbox = (await card()).getByRole('checkbox', { name: `Done: ${text}` })
    await waitFor(() => {
      expect(checkbox).toBeEnabled()
      expect(checkbox).toHaveFocus()
    })
  })

  test('after deleting, focus goes to the card heading', async () => {
    app({ 'GET todos/': [[200, todos], [200, { todos: [late, finished] }]], 'DELETE todos/2/': [[204]] })
    open('/home')
    await userEvent.click(await (await card()).findByRole('button', { name: 'Delete: Tidy the backlog' }))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'To-dos' })).toHaveFocus())
  })

  test('deletes one to-do and reloads the list', async () => {
    const api = app({ 'DELETE todos/2/': [[204]] })
    open('/home')
    await userEvent.click(await (await card()).findByRole('button', { name: 'Delete: Tidy the backlog' }))
    await waitFor(() => expect(api.sent().filter((s) => s === 'GET todos/')).toHaveLength(2))
    expect(posts(api.sent())).toEqual(['DELETE todos/2/'])
  })

  test('a to-do already gone says so, even though the reload removes its row', async () => {
    const api = app({
      'GET todos/': [[200, todos], [200, { todos: [late, finished] }]],
      'DELETE todos/2/': [[404, { code: 'not_found', message: 'Not found.' }]],
    })
    open('/home')
    await userEvent.click(await (await card()).findByRole('button', { name: 'Delete: Tidy the backlog' }))
    expect(await screen.findByText('Not found.')).toBeInTheDocument()
    await waitFor(() => expect(api.sent().filter((s) => s === 'GET todos/')).toHaveLength(2))
  })

  test('clear done asks first, and says it covers every company', async () => {
    const api = app({ 'POST todos/clear-done/': [[200, { deleted: 1 }]] })
    open('/home')
    await userEvent.click(await (await card()).findByRole('button', { name: 'Clear done' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText(/all your companies/)).toBeInTheDocument()
    expect(posts(api.sent())).toEqual([])
    await userEvent.click(dialog.getByRole('button', { name: 'Delete done to-dos' }))
    expect(await screen.findByText('1 to-do deleted.')).toBeInTheDocument()
  })
})
