import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { entry, lockedSheet, log, sheet, suggestion } from '@/test/dsr'
import { open, server, type Answer } from '@/test/server'
import { signedIn } from '@/test/session'
import { filters, meta } from '@/test/tickets'

const app = (more: Record<string, Answer[]> = {}) =>
  server({
    'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET tickets/filters/': [[200, filters]], 'GET notifications/': [[404, {}]],
    'GET dsr/': [[200, sheet]], 'GET dsr/suggestions/': [[200, { suggestions: [suggestion] }]], ...more,
  })
const row = (name: string) => screen.findByRole('listitem', { name })

describe('DSR day sheet', () => {
  test('shows entries as plain text, flags them, and offers edit only where allowed', async () => {
    app()
    open('/dsr?date=2026-11-20')
    const first = await row(entry.task_name)
    expect(first).toHaveTextContent('1.50 h')
    expect(first).toHaveTextContent('Needs time')
    expect(first).toHaveTextContent('Unverified')
    expect(first).toHaveTextContent('<img src=x>')
    expect(document.querySelector('img')).toBeNull()
    expect(within(first).getByRole('link', { name: 'AUM-014' })).toHaveAttribute('href', '/tickets/5')
    expect(within(first).getByRole('button', { name: 'Edit' })).toBeInTheDocument()
    expect(within(await row('Stand-up')).queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText('Total 1.75 h')).toBeInTheDocument()
  })

  test('adds an entry for the day, sending hours as typed, and shows field errors', async () => {
    const s = app({ 'POST dsr/': [[400, { code: 'invalid', message: 'Check the highlighted fields.', fields: { hours: ['Use a time like 1h 30m, 45m or 1.5'] } }], [201, entry]] })
    const user = userEvent.setup()
    open('/dsr?date=2026-11-20')
    await user.type(await screen.findByLabelText('Task'), 'Plan the sprint')
    await user.type(screen.getByLabelText('Time spent'), 'abc')
    await user.click(screen.getByRole('button', { name: 'Add entry' }))
    expect(await screen.findByText('Use a time like 1h 30m, 45m or 1.5')).toBeInTheDocument()
    await user.clear(screen.getByLabelText('Time spent'))
    await user.type(screen.getByLabelText('Time spent'), '1h 30m')
    await user.click(screen.getByRole('button', { name: 'Add entry' }))
    await waitFor(() => expect(screen.getByLabelText('Task')).toHaveValue(''))
    expect(s.bodyOf('POST dsr/')).toEqual({ task_name: 'Plan the sprint', hours: 'abc', product: null, category: 'ticket', status: 'completed', notes: '', date: '2026-11-20' })
  })

  test('PATCH sends only what changed', async () => {
    const s = app({ 'PATCH dsr/41/': [[200, entry]] })
    const user = userEvent.setup()
    open('/dsr?date=2026-11-20')
    await user.click(within(await row(entry.task_name)).getByRole('button', { name: 'Edit' }))
    const dialog = await screen.findByRole('dialog', { name: 'Edit entry' })
    expect(within(dialog).getByLabelText('Time spent')).toHaveValue('1.50')
    await user.clear(within(dialog).getByLabelText('Time spent'))
    await user.type(within(dialog).getByLabelText('Time spent'), '2h')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(s.bodyOf('PATCH dsr/41/')).toEqual({ hours: '2h' })
  })

  test('asks before deleting', async () => {
    const s = app({ 'DELETE dsr/41/': [[204]] })
    const user = userEvent.setup()
    open('/dsr?date=2026-11-20')
    await user.click(within(await row(entry.task_name)).getByRole('button', { name: 'Delete' }))
    expect(s.sent()).not.toContain('DELETE dsr/41/')
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(s.sent()).toContain('DELETE dsr/41/'))
  })

  test('adds a suggested ticket, and keeps the person and day', async () => {
    const s = app({ 'POST dsr/suggestions/add/': [[201, entry]] })
    const user = userEvent.setup()
    open('/dsr?date=2026-11-20&user_id=2')
    await user.click(await screen.findByRole('button', { name: 'Add AUM-020' }))
    await waitFor(() => expect(s.sent()).toContain('POST dsr/suggestions/add/'))
    expect(s.bodyOf('POST dsr/suggestions/add/')).toEqual({ user_id: 2, date: '2026-11-20', ticket_id: 7, hours: '2.00' })
    expect(s.sent()).toContain('GET dsr/suggestions/?date=2026-11-20&user_id=2')
    expect(screen.queryByRole('button', { name: 'Add all' })).not.toBeInTheDocument() // not today
  })

  test('a locked day says why and offers no form, and no team list without one', async () => {
    const s = app({ 'GET dsr/': [[200, lockedSheet]] })
    open('/dsr?date=2026-11-20')
    expect(await screen.findByText(lockedSheet.locked_reason)).toBeInTheDocument()
    expect(screen.getByText('Nothing logged')).toBeInTheDocument()
    expect(screen.queryByLabelText('Task')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Person' })).not.toBeInTheDocument()
    expect(s.sent().some((k) => k.startsWith('GET dsr/suggestions/'))).toBe(false)
  })

  test("shows the server's message when someone else's sheet is refused", async () => {
    app({ 'GET dsr/': [[403, { code: 'forbidden', message: "Only owners and admins can open someone else's DSR." }]] })
    open('/dsr?user_id=2')
    expect(await screen.findByText("Only owners and admins can open someone else's DSR.")).toBeInTheDocument()
  })
})

describe('DSR log', () => {
  test('keeps the filters in the CSV link and says when rows are left out', async () => {
    app({ 'GET dsr/log/': [[200, log]] })
    open('/dsr/log?range=30d&user_id=all&q=review')
    expect(await screen.findByRole('link', { name: 'Download CSV' })).toHaveAttribute('href', '/api/web/v1/dsr/log/?range=30d&user_id=all&q=review&export=csv')
    expect(screen.getByText(/Too many entries to show/)).toBeInTheDocument()
    expect(within(await row(entry.task_name)).getByText('Ann Lee')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /edit|delete/i })).not.toBeInTheDocument()
  })

  test('has an empty state', async () => {
    app({ 'GET dsr/log/': [[200, { ...log, days: [], count: 0, truncated: false }]] })
    open('/dsr/log')
    expect(await screen.findByText('No entries')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Download CSV' })).toHaveAttribute('href', '/api/web/v1/dsr/log/?export=csv')
  })
})
