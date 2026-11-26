import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { pick } from '@/test/pick'
import { open, server, type Answer } from '@/test/server'
import { signedIn } from '@/test/session'
import { dev, list, memberPage } from '@/test/team'
import { meta } from '@/test/tickets'

const app = (more: Record<string, Answer[]> = {}) =>
  server({ 'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET team/': [[200, list]], 'GET team/11/': [[200, memberPage]], ...more })
const writes = (sent: string[]) => sent.filter((s) => !s.startsWith('GET'))

describe('team list', () => {
  test('lists people as plain text and hides what the server withholds', async () => {
    app()
    open('/team')
    expect(await screen.findByRole('link', { name: '<b>Dev</b> One' })).toHaveAttribute('href', '/team/11')
    expect(screen.getByText('ann@example.com')).toBeInTheDocument()
    expect(screen.queryByText('null')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Add member' })).toBeInTheDocument()
  })

  test('keeps search, role, sort and page in the address and sends them', async () => {
    const api = app()
    const router = open('/team?role=developer&sort=name&page=2&per_page=10')
    await screen.findByRole('link', { name: '<b>Dev</b> One' })
    expect(api.sent()).toContain('GET team/?q=&role=developer&sort=name&page=2&per_page=10'.replace('q=&', ''))
    await userEvent.type(screen.getByRole('searchbox', { name: /search team/i }), 'dev')
    await waitFor(() => expect(router.state.location.search).toBe('?role=developer&sort=name&per_page=10&q=dev'))
  })

  test('only offers adding when the server says so', async () => {
    app({ 'GET team/': [[200, { ...list, can_manage: false }]] })
    open('/team')
    await screen.findByRole('link', { name: '<b>Dev</b> One' })
    expect(screen.queryByRole('link', { name: 'Add member' })).not.toBeInTheDocument()
  })

  test('has empty and error states', async () => {
    app({ 'GET team/': [[200, { ...list, results: [], count: 0 }]] })
    open('/team?q=zzz')
    expect(await screen.findByText('Nobody matches')).toBeInTheDocument()
  })

  test('shows the server message when it fails', async () => {
    app({ 'GET team/': [[429, { code: 'rate_limited', message: 'Too many requests.' }]] })
    open('/team')
    expect(await screen.findByText('Too many requests.')).toBeInTheDocument()
  })
})

describe('member page', () => {
  test('shows their work, and buttons only as the server allows', async () => {
    app()
    open('/team/11')
    expect(await screen.findByRole('heading', { level: 1, name: '<b>Dev</b> One' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '<i>Broken</i> login' })).toHaveAttribute('href', '/tickets/5')
    expect(screen.getByText('First ticket resolved')).toBeInTheDocument()
    expect(screen.getByText('Showing 1 of 12 open tickets.')).toBeInTheDocument()
    expect(screen.queryByText('Email')).not.toBeInTheDocument()
    expect(screen.queryByText('Discord ID')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument()
  })

  test('hides both buttons when neither is allowed', async () => {
    app({ 'GET team/11/': [[200, { ...memberPage, member: { ...dev, can_edit: false, can_remove: false } }]] })
    open('/team/11')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument()
  })

  test('says what removing does and only removes after a yes', async () => {
    const api = app({ 'DELETE team/11/': [[204]] })
    const router = open('/team/11')
    await userEvent.click(await screen.findByRole('button', { name: 'Remove' }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveTextContent('They lose access, their open tickets are unassigned from them, and they leave payroll from today.')
    expect(writes(api.sent())).toEqual([])
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/team'))
  })

  test('a missing member says so', async () => {
    app({ 'GET team/11/': [[404, { code: 'not_found', message: 'Not found.' }]] })
    open('/team/11')
    expect(await screen.findByText('Person not found')).toBeInTheDocument()
  })
})

describe('adding and editing', () => {
  const fill = async () => {
    await userEvent.type(await screen.findByLabelText('Username'), 'newbie')
    await userEvent.type(screen.getByLabelText('Email'), 'n@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'hunter22-SECRET')
  }

  test('shows field errors, then adds once and keeps the password nowhere', async () => {
    const api = app({ 'POST team/': [[400, { code: 'invalid', message: 'Check the highlighted fields.', fields: { username: ['This username is already taken.'] } }], [201, dev]] })
    const log = vi.spyOn(console, 'log')
    const router = open('/team/new')
    await fill()
    await userEvent.click(screen.getByRole('button', { name: 'Add member' }))
    expect(await screen.findByText('This username is already taken.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add member' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/team/11'))
    expect(writes(api.sent())).toEqual(['POST team/', 'POST team/'])
    expect(JSON.stringify({ ...localStorage, ...sessionStorage }) + JSON.stringify(log.mock.calls)).not.toContain('SECRET')
    expect(document.body.innerHTML).not.toContain('SECRET')
    log.mockRestore()
  })

  test('offers every role but owner', async () => {
    app()
    open('/team/new')
    const trigger = await screen.findByRole('combobox', { name: 'Role' })
    trigger.focus()
    await userEvent.keyboard('{Enter}')
    const names = (await screen.findAllByRole('option')).map((o) => o.textContent)
    expect(names).not.toContain('Owner')
    expect(names).toContain('Developer')
  })

  test('does not retry adding, even when the token is out of date', async () => {
    const api = app({ 'POST team/': [[403, { code: 'csrf_failed', message: 'Your session token is out of date.' }]] })
    open('/team/new')
    await fill()
    await userEvent.click(screen.getByRole('button', { name: 'Add member' }))
    expect(await screen.findByText('Your session token is out of date.')).toBeInTheDocument()
    expect(writes(api.sent())).toEqual(['POST team/'])
  })

  test('edit sends only what changed', async () => {
    // Only owners and admins can edit, and they see the email.
    const api = app({ 'GET team/11/': [[200, { ...memberPage, member: { ...dev, email: 'dev@example.com', discord_id: '' } }]], 'PATCH team/11/': [[200, dev]] })
    const router = open('/team/11/edit')
    const last = await screen.findByLabelText('Last name')
    await userEvent.clear(last)
    await userEvent.type(last, 'Two')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Never marked late' }))
    await pick('Role', 'Support')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/team/11'))
    expect(api.bodyOf('PATCH team/11/')).toEqual({ last_name: 'Two', late_exempt: true, role: 'support' })
  })

  test('edit refuses when the server does not allow it', async () => {
    app({ 'GET team/11/': [[200, { ...memberPage, member: { ...dev, can_edit: false } }]] })
    open('/team/11/edit')
    expect(await screen.findByText('You cannot edit this person')).toBeInTheDocument()
  })
})
