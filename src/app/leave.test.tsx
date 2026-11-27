import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { pick } from '@/test/pick'
import { calendar, myLeave, policy, preview, queue, request } from '@/test/leave'
import { open, server, type Answer } from '@/test/server'
import { permissionsFor, signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const member = { ...signedIn, company: { id: 1, name: 'Acme Corp', role: 'developer' as const }, permissions: permissionsFor('developer') }
const app = (more: Record<string, Answer[]> = {}) =>
  server({ 'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET notifications/': [[404, {}]], 'GET leave/': [[200, myLeave]], ...more })
const pages = () => screen.getByRole('navigation', { name: 'Leave pages' })
const choose = async (user: ReturnType<typeof userEvent.setup>) => {
  await screen.findByRole('combobox', { name: 'Leave type' })
  await pick('Leave type', 'Casual')
  await user.type(screen.getByLabelText('First day'), '2026-12-01')
  await user.type(screen.getByLabelText('Last day'), '2026-12-02')
}

describe('my leave', () => {
  test('shows balances and requests as the server wrote them', async () => {
    app()
    open('/leave')
    expect(await screen.findByRole('listitem', { name: 'Casual' })).toHaveTextContent('9.5 of 12.0 paid days left')
    const waiting = screen.getByRole('listitem', { name: '1 Dec 2026 to 2 Dec 2026' })
    expect(waiting).toHaveTextContent('<b>family</b>')
    expect(waiting).toHaveTextContent('2.0 days (2.0 paid, 0.0 unpaid)')
    expect(within(screen.getByRole('listitem', { name: '5 Nov 2026, half day' })).queryByRole('button')).not.toBeInTheDocument()
  })

  test('a member who cannot approve sees no approval or leave type links', async () => {
    app({ 'GET session/': [[200, member]], 'GET leave/': [[200, { ...myLeave, can_approve: false }]] })
    open('/leave')
    await screen.findByRole('listitem', { name: 'Casual' })
    expect(within(pages()).queryByRole('link', { name: 'Approvals' })).not.toBeInTheDocument()
    expect(within(pages()).queryByRole('link', { name: 'Leave types' })).not.toBeInTheDocument()
  })

  test('shows the price before it can be requested, then sends the same dates', async () => {
    const s = app({ 'POST leave/preview/': [[200, preview]], 'POST leave/': [[201, request]] })
    const user = userEvent.setup()
    open('/leave')
    const send = await screen.findByRole('button', { name: 'Request leave' })
    expect(send).toBeDisabled()
    await choose(user)
    expect(await screen.findByText('2.0 days: 1.0 paid, 1.0 unpaid', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('Only 1 paid day is left this month.')).toBeInTheDocument()
    expect(screen.getByText('Dev Rao is also off.')).toBeInTheDocument()
    expect(s.sent()).not.toContain('POST leave/')
    await user.type(screen.getByLabelText('Reason (optional)'), 'Trip')
    await user.click(send)
    await waitFor(() => expect(s.sent()).toContain('POST leave/'))
    expect(s.bodyOf('POST leave/')).toEqual({ policy_id: '3', start_date: '2026-12-01', end_date: '2026-12-02', is_half_day: false, reason: 'Trip' })
  })

  test('a refused preview shows why and keeps the button off', async () => {
    app({ 'POST leave/preview/': [[400, { code: 'invalid', message: 'You already have leave on these dates.', fields: { __all__: ['You already have leave on these dates.'] } }]] })
    const user = userEvent.setup()
    open('/leave')
    await choose(user)
    expect(await screen.findByText('You already have leave on these dates.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Request leave' })).toBeDisabled()
  })

  test('asks before cancelling', async () => {
    const s = app({ 'POST leave/8/cancel/': [[200, { ...request, status: 'cancelled' }]] })
    const user = userEvent.setup()
    open('/leave')
    await user.click(await screen.findByRole('button', { name: 'Cancel request' }))
    expect(s.sent()).not.toContain('POST leave/8/cancel/')
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel request' }))
    await waitFor(() => expect(s.sent()).toContain('POST leave/8/cancel/'))
  })
})

describe('leave approvals', () => {
  const approvals = (more: Record<string, Answer[]> = {}) => app({ 'GET leave/approvals/': [[200, queue]], ...more })

  test('shows the split and clash, and approves as asked with an empty body', async () => {
    const s = approvals({ 'POST leave/8/approve/': [[200, request]] })
    const user = userEvent.setup()
    open('/leave/approvals')
    const item = await screen.findByRole('listitem', { name: /Dev Rao/ })
    expect(item).toHaveTextContent('If approved now: 1.0 paid, 1.0 unpaid.')
    expect(item).toHaveTextContent('Ann Lee is also off.')
    await user.click(within(item).getByRole('button', { name: 'Approve' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Approve' }))
    await waitFor(() => expect(s.sent()).toContain('POST leave/8/approve/'))
    expect(s.bodyOf('POST leave/8/approve/')).toEqual({})
  })

  test('sends only the changes, with a manual split', async () => {
    const s = approvals({ 'POST leave/8/approve/': [[400, { code: 'invalid', message: 'This leave has already started, so it can only be rejected.', fields: { __all__: ['This leave has already started, so it can only be rejected.'] } }]] })
    const user = userEvent.setup()
    open('/leave/approvals')
    await user.click(await screen.findByRole('button', { name: 'Change and approve' }))
    const dialog = await screen.findByRole('dialog', { name: 'Change and approve' })
    await pick('Paid and unpaid', 'Set them myself')
    await user.type(within(dialog).getByLabelText('Note (optional)'), 'ok')
    await user.click(within(dialog).getByRole('button', { name: 'Approve' }))
    expect(await within(dialog).findByText('This leave has already started, so it can only be rejected.')).toBeInTheDocument()
    expect(s.bodyOf('POST leave/8/approve/')).toEqual({ split_mode: 'manual', paid_days: '1.0', unpaid_days: '1.0', note: 'ok' })
  })

  test('someone else deciding first shows the message and reloads', async () => {
    const s = approvals({ 'POST leave/8/reject/': [[409, { code: 'conflict', message: 'That request has already been decided.' }]] })
    const user = userEvent.setup()
    open('/leave/approvals')
    await user.click(await screen.findByRole('button', { name: 'Reject' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Reject' }))
    expect(await screen.findByText('That request has already been decided.')).toBeInTheDocument()
    await waitFor(() => expect(s.sent().filter((k) => k === 'GET leave/approvals/')).toHaveLength(2))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(s.bodyOf('POST leave/8/reject/')).toEqual({ note: '' })
  })

  test("shows the server's message to someone who cannot approve", async () => {
    app({ 'GET leave/approvals/': [[403, { code: 'forbidden', message: 'Only leave approvers can do this.' }]] })
    open('/leave/approvals')
    expect(await screen.findByText('Only leave approvers can do this.')).toBeInTheDocument()
  })
})

describe('leave calendar and types', () => {
  test('lists who is off, with no leave type when the server leaves it blank', async () => {
    const s = app({ 'GET leave/calendar/': [[200, calendar]] })
    open('/leave/calendar?month=2026-12')
    const first = await screen.findByRole('listitem', { name: '1 Dec 2026' })
    expect(first).toHaveTextContent('Dev Rao')
    expect(first).toHaveTextContent('Ann Lee · half day · waiting')
    expect(screen.getByRole('listitem', { name: '2 Dec 2026' })).toHaveTextContent('Holiday: Founders day')
    await userEvent.click(screen.getByRole('button', { name: 'Next month' }))
    await waitFor(() => expect(s.sent()).toContain('GET leave/calendar/?month=2027-01'))
  })

  test('goes back a month across a year', async () => {
    const s = app({ 'GET leave/calendar/': [[200, { ...calendar, month: '2027-01' }]] })
    open('/leave/calendar?month=2027-01')
    await screen.findByText('Jan 2027')
    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }))
    await waitFor(() => expect(s.sent()).toContain('GET leave/calendar/?month=2026-12'))
  })

  test('editing a leave type sends only the change, and a cleared limit as null', async () => {
    const s = app({ 'GET leave/policies/': [[200, { results: [policy] }]], 'PATCH leave/policies/3/': [[200, policy]] })
    const user = userEvent.setup()
    open('/leave/policies')
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await user.clear(screen.getByLabelText('Paid days a year'))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(s.sent()).toContain('PATCH leave/policies/3/'))
    expect(s.bodyOf('PATCH leave/policies/3/')).toEqual({ max_days_per_year: null })
  })
})
