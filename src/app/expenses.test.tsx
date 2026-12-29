import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { splitItems } from '@/expenses/items'
import { detail, emptyLedger, expense, frozen, ledger } from '@/test/expenses'
import { open, server, type Answer } from '@/test/server'
import { permissionsFor, signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const app = (more: Record<string, Answer[]> = {}) =>
  server({ 'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET notifications/': [[404, {}]], 'GET expenses/': [[200, ledger]], 'GET expenses/4/': [[200, detail]], ...more })

describe('expense list', () => {
  test('writes money from text, says when rows are left out, and keeps filters in the CSV link', async () => {
    app()
    open('/expenses?month=all&category=trip&paid_by=2&q=cab')
    const list = await screen.findByRole('list', { name: 'Expenses' })
    expect(list).toHaveTextContent('₹12,34,567.50')
    expect(within(list).getAllByRole('link', { name: '<b>Cab</b> to the client' })[0]).toHaveAttribute('href', '/expenses/4')
    expect(screen.getByText('Showing the newest 2 of 230. The totals cover all of them.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Download CSV' })).toHaveAttribute('href', '/api/web/v1/expenses/export/?month=all&category=trip&paid_by=2&q=cab')
  })

  test('oldest first asks the server for that order', async () => {
    const s = app()
    const user = userEvent.setup()
    const router = open('/expenses')
    const sort = await screen.findByRole('combobox', { name: 'Sort by' })
    expect(sort).toHaveTextContent('Newest first')
    act(() => sort.focus())
    await user.keyboard('Oldest')
    await waitFor(() => expect(s.sent()).toContain('GET expenses/?sort=date'))
    expect(router.state.location.search).toBe('?sort=date')
    expect(await screen.findByText('Showing the oldest 2 of 230. The totals cover all of them.')).toBeInTheDocument()
  })

  test('asks before paying everything, then sends the current filters', async () => {
    const s = app({ 'POST expenses/salary-all/': [[200, { count: 3 }]] })
    const user = userEvent.setup()
    open('/expenses?category=trip&q=cab')
    const dev = await screen.findByRole('listitem', { name: 'Dev Rao' })
    expect(within(screen.getByRole('listitem', { name: 'Ann Lee' })).queryByRole('button')).not.toBeInTheDocument()
    await user.click(within(dev).getByRole('button', { name: 'Add all to salary' }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveTextContent('December 2026 (27 Nov to 26 Dec), Trip, matching "cab"')
    expect(s.sent()).not.toContain('POST expenses/salary-all/')
    await user.click(within(dialog).getByRole('button', { name: 'Add to salary' }))
    await waitFor(() => expect(s.sent()).toContain('POST expenses/salary-all/'))
    expect(s.bodyOf('POST expenses/salary-all/')).toEqual({ paid_by: 2, mode: 'salary', month: '2026-12', category: 'trip', q: 'cab' })
    expect(await screen.findByText('3 expenses of Dev Rao updated')).toBeInTheDocument()
  })

  test('has an empty state', async () => {
    app({ 'GET expenses/': [[200, emptyLedger]] })
    open('/expenses')
    expect(await screen.findByText('No expenses in this period')).toBeInTheDocument()
  })

  test('someone without the permission has no menu link, and the expenses are never asked for', async () => {
    const api = app({
      'GET session/': [[200, { ...signedIn, company: { id: 1, name: 'Acme Corp', role: 'developer' as const }, permissions: permissionsFor('developer') }]],
      'GET expenses/': [[403, { code: 'forbidden', message: 'Only owners and admins can do this.' }]],
    })
    open('/expenses')
    expect(await screen.findByText('Only people who manage expenses can open this.')).toBeInTheDocument()
    expect(api.sent().filter((s) => s.startsWith('GET expenses/'))).toEqual([])
    expect(screen.queryByRole('link', { name: 'Expenses' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Add expense' })).not.toBeInTheDocument()
  })

  test('adds an expense with the amount as typed', async () => {
    const s = app({ 'POST expenses/': [[400, { code: 'invalid', message: 'Check the highlighted fields.', fields: { amount: ['Enter a number.'] } }], [201, expense]] })
    const user = userEvent.setup()
    const router = open('/expenses')
    await user.click(await screen.findByRole('button', { name: 'Add expense' }))
    const box = await screen.findByRole('dialog')
    const amount = await screen.findByLabelText('Amount (₹)')
    await user.type(amount, '200000.5')
    expect(amount).toHaveValue('2,00,000.5')
    // Typing in the middle keeps the cursor where it was.
    await user.type(amount, '9', { initialSelectionStart: 1, initialSelectionEnd: 1 })
    expect(amount).toHaveValue('29,00,000.5')
    await user.keyboard('{Backspace}')
    expect(amount).toHaveValue('2,00,000.5')
    await user.click(within(box).getByRole('button', { name: 'Add expense' }))
    expect(await screen.findByText('Enter a number.')).toBeInTheDocument()
    expect(s.bodyOf('POST expenses/')).toMatchObject({ amount: '2,00,000.5', paid_by: 1, category: 'tea', category_other: '', note: '' })
    await user.click(within(box).getByRole('button', { name: 'Add expense' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(router.state.location.pathname).toBe('/expenses')
    expect(await screen.findByText('Expense added')).toBeInTheDocument()
  })
})

describe('several costs in one trip', () => {
  const trip = { ...expense, amount: '1100.50', note: '700 - Petrol ~ 400.50 - Dinner' }

  test('adds them up and sends one expense', async () => {
    const s = app({ 'POST expenses/': [[201, trip]] })
    const user = userEvent.setup()
    open('/expenses')
    await user.click(await screen.findByRole('button', { name: 'Add expense' }))
    const box = await screen.findByRole('dialog')
    await user.type(await within(box).findByLabelText('Amount (₹)'), '700')
    await user.type(within(box).getByLabelText('Note (optional)'), 'Petrol')
    expect(within(box).queryByRole('button', { name: 'Add another cost' })).not.toBeInTheDocument()
    // By keyboard: the test browser cannot open the list with a pointer.
    act(() => within(box).getByRole('combobox', { name: 'Category' }).focus())
    await user.keyboard('Trip')
    // What was typed before choosing the trip is its first cost.
    expect(within(box).getByLabelText('What for')).toHaveValue('Petrol')
    await user.click(within(box).getByRole('button', { name: 'Add another cost' }))
    await user.type(within(box).getByLabelText('Amount 2'), '400.50')
    expect(box).toHaveTextContent('Total ₹1,100.50')
    await user.click(within(box).getByRole('button', { name: 'Add expense' }))
    expect(await within(box).findByText('Say what it was for.')).toBeInTheDocument()
    expect(s.sent()).not.toContain('POST expenses/')
    await user.type(within(box).getByLabelText('What for 2'), 'Dinner')
    await user.click(within(box).getByRole('button', { name: 'Add expense' }))
    await waitFor(() => expect(s.sent().filter((k) => k === 'POST expenses/')).toHaveLength(1))
    expect(s.bodyOf('POST expenses/')).toMatchObject({ amount: '1100.50', category: 'trip', note: '700 - Petrol ~ 400.50 - Dinner' })
  })

  test('shows each cost, and editing brings the rows back', async () => {
    const s = app({ 'GET expenses/4/': [[200, { ...detail, expense: trip }]], 'PATCH expenses/4/': [[200, trip]] })
    const user = userEvent.setup()
    open('/expenses/4')
    expect(await screen.findByRole('list', { name: 'Costs' })).toHaveTextContent('Petrol₹700Dinner₹400.50')
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await user.click(await screen.findByRole('button', { name: 'Remove cost 1' }))
    expect(screen.getByLabelText('What for')).toHaveValue('Dinner')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(s.sent()).toContain('PATCH expenses/4/'))
    expect(s.bodyOf('PATCH expenses/4/')).toEqual({ amount: '400.50', note: 'Dinner' })
  })

  test('a note that only looks like a list stays a note', () => {
    expect(splitItems('900.00', '700 - Petrol ~ 400 - Dinner')).toEqual([{ amount: '900.00', what: '700 - Petrol ~ 400 - Dinner' }])
    expect(splitItems('0.30', '0.1 - a ~ 0.2 - b')).toHaveLength(2)
  })
})

describe('one expense', () => {
  test('sets (not flips) salary and paid back', async () => {
    const s = app({ 'POST expenses/4/salary/': [[200, expense]], 'POST expenses/4/repaid/': [[200, expense]] })
    const user = userEvent.setup()
    open('/expenses/4')
    await user.click(await screen.findByRole('button', { name: 'Add to salary' }))
    await waitFor(() => expect(s.sent()).toContain('POST expenses/4/salary/'))
    expect(s.bodyOf('POST expenses/4/salary/')).toEqual({ to_salary: true })
    await waitFor(() => expect(screen.getByRole('button', { name: 'Mark paid back' })).toBeEnabled())
    await user.click(screen.getByRole('button', { name: 'Mark paid back' }))
    await waitFor(() => expect(s.sent()).toContain('POST expenses/4/repaid/'))
    expect(s.bodyOf('POST expenses/4/repaid/')).toEqual({ repaid: true })
  })

  test('on a payslip everything that changes it is off', async () => {
    app({ 'GET expenses/5/': [[200, { expense: frozen, comments: [] }]] })
    open('/expenses/5')
    expect(await screen.findByText('This expense is on a payslip, so it cannot be changed.')).toBeInTheDocument()
    for (const name of ['Take off salary', 'Mark paid back', 'Edit', 'Delete']) expect(screen.getByRole('button', { name })).toBeDisabled()
  })

  test('a 409 shows the message and reloads', async () => {
    const s = app({ 'POST expenses/4/salary/': [[409, { code: 'conflict', message: 'This expense is already on a payslip.' }]] })
    open('/expenses/4')
    await userEvent.click(await screen.findByRole('button', { name: 'Add to salary' }))
    expect(await screen.findByText('This expense is already on a payslip.')).toBeInTheDocument()
    await waitFor(() => expect(s.sent().filter((k) => k === 'GET expenses/4/')).toHaveLength(2))
  })

  test('edit sends only the change', async () => {
    const s = app({ 'PATCH expenses/4/': [[200, expense]] })
    const user = userEvent.setup()
    open('/expenses/4')
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    const amount = await screen.findByLabelText('Amount (₹)')
    await user.clear(amount)
    await user.type(amount, '99.90')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(s.sent()).toContain('PATCH expenses/4/'))
    expect(s.bodyOf('PATCH expenses/4/')).toEqual({ amount: '99.90' })
  })

  test('comments are plain text, and only your own can be deleted', async () => {
    const s = app({ 'POST expenses/4/comments/': [[201, detail]], 'DELETE expenses/4/comments/11/': [[204]] })
    const user = userEvent.setup()
    open('/expenses/4')
    expect(await screen.findByText('<img src=x>')).toBeInTheDocument()
    expect(document.querySelector('img')).toBeNull()
    expect(screen.getAllByRole('button', { name: 'Delete' })).toHaveLength(2) // the expense and one comment
    await user.type(screen.getByLabelText('Add a comment'), 'Thanks')
    await user.click(screen.getByRole('button', { name: 'Comment' }))
    await waitFor(() => expect(s.sent()).toContain('POST expenses/4/comments/'))
    expect(s.bodyOf('POST expenses/4/comments/')).toEqual({ body: 'Thanks' })
    await user.click(screen.getAllByRole('button', { name: 'Delete' })[1]!)
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(s.sent()).toContain('DELETE expenses/4/comments/11/'))
  })

  test('deleting leaves the page without asking for the expense again', async () => {
    const s = app({ 'DELETE expenses/4/': [[204]] })
    const user = userEvent.setup()
    const router = open('/expenses/4')
    await user.click((await screen.findAllByRole('button', { name: 'Delete' }))[0]!)
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/expenses'))
    expect(s.sent().filter((k) => k === 'GET expenses/4/')).toHaveLength(1)
  })
})
