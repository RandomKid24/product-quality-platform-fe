import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import * as b from '@/test/batch10'
import { open, server, type Answer } from '@/test/server'
import { permissionsFor, signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const csrf: Answer = [403, { code: 'csrf_failed', message: 'Try again.' }]
const full = { ...meta, product_icons: ['package', 'chart-column'], product_environments: [{ value: 'production', label: 'Production' }], project_stages: [{ value: 'fe', label: 'FE' }] }
const as = (role: string) => ({ ...signedIn, company: { ...signedIn.company, role }, permissions: permissionsFor(role) })
const readOnly = { ...b.product, permissions: { can_manage: false, can_manage_keys: false, can_work: false } }
const app = (more: Record<string, Answer[]> = {}) =>
  server({
    'GET session/': [[200, signedIn]], 'GET meta/': [[200, full]], 'GET products/3/': [[200, b.product]],
    'GET products/3/api-keys/': [[200, { results: [b.apiKey] }]], 'GET products/3/lifecycle/': [[200, b.lifecycle]],
    'GET products/3/project/': [[200, b.plan]], 'GET products/3/crunch/': [[200, { results: [], can_work: false }]],
    'GET products/3/log/': [[200, b.noEntries]], 'GET products/3/settings/': [[200, b.settings]],
    ...more,
  })
const button = (name: string | RegExp) => screen.findByRole('button', { name })
const click = async (name: string | RegExp) => userEvent.click(await button(name))
const count = (sent: string[], key: string) => sent.filter((s) => s === key).length

describe('API keys', () => {
  test('shows a new key once, and keeps it nowhere after the box closes', async () => {
    const api = app({ 'POST products/3/api-keys/': [[201, { key: b.SECRET, api_key: b.apiKey }]] })
    open('/products/3/keys')
    await userEvent.type(await screen.findByLabelText('Name for a new key'), 'Live site')
    await click('Create key')
    expect(await screen.findByDisplayValue(b.SECRET)).toBeInTheDocument()
    expect(api.bodyOf('POST products/3/api-keys/')).toEqual({ name: 'Live site' })
    await click('I have saved it')
    await waitFor(() => expect(screen.queryByDisplayValue(b.SECRET)).not.toBeInTheDocument())
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(b.SECRET)
  })

  test('never sends a create twice', async () => {
    const api = app({ 'POST products/3/api-keys/': [csrf] })
    open('/products/3/keys')
    await click('Create key')
    expect(await screen.findByText('Try again.')).toBeInTheDocument()
    expect(count(api.sent(), 'POST products/3/api-keys/')).toBe(1)
  })

  test('says so when a key can no longer be rotated', async () => {
    const api = app({ 'POST api-keys/5/rotate/': [[409, { code: 'conflict', message: 'Only a working key can be rotated.' }]] })
    open('/products/3/keys')
    await click('Rotate Live site')
    await click('Rotate key')
    expect(await screen.findByText('Only a working key can be rotated. Create a new key instead.')).toBeInTheDocument()
    expect(api.bodyOf('POST api-keys/5/rotate/')).toEqual({ grace: '1d' })
    expect(count(api.sent(), 'POST api-keys/5/rotate/')).toBe(1)
  })

  test('a viewer gets "No access" and the keys are not asked for', async () => {
    const api = app({ 'GET session/': [[200, as('viewer')]], 'GET products/3/': [[200, readOnly]] })
    open('/products/3/keys')
    expect(await screen.findByText('No access')).toBeInTheDocument()
    expect(api.sent().filter((s) => s.includes('api-keys'))).toEqual([])
  })
})

describe('products', () => {
  test('a milestone step is sent once, even when the token is out of date', async () => {
    const api = app({ 'POST milestones/8/toggle/': [csrf] })
    open('/products/3')
    await click('Change status of Beta')
    expect(await screen.findByText('Try again.')).toBeInTheDocument()
    expect(count(api.sent(), 'POST milestones/8/toggle/')).toBe(1)
  })

  test('a person who may not manage the product never asks for its settings', async () => {
    const api = app({ 'GET products/3/': [[200, { ...b.product, permissions: { can_manage: false, can_manage_keys: true, can_work: true } }]] })
    open('/products/3/edit')
    expect(await screen.findByText('Only people who manage this product can change it.')).toBeInTheDocument()
    expect(api.sent()).not.toContain('GET products/3/settings/')
  })

  test('an edit sends only what changed', async () => {
    const api = app({ 'PATCH products/3/': [[200, b.settings]] })
    open('/products/3/edit')
    const name = await screen.findByLabelText('Name')
    await userEvent.type(name, ' 2')
    await click('Save changes')
    await waitFor(() => expect(api.sent()).toContain('PATCH products/3/'))
    expect(api.bodyOf('PATCH products/3/')).toEqual({ name: 'Aurora 2' })
  })

  test('puts the server’s field message on its field', async () => {
    app({
      'GET products/key-suggestion/': [[200, { key: 'BOR' }]],
      'POST products/': [[400, { code: 'invalid', message: 'Check the highlighted fields.', fields: { key: ['That prefix is taken.'] } }]],
    })
    open('/products/new')
    await userEvent.type(await screen.findByLabelText('Name'), 'Borealis')
    expect(await screen.findByText(/such as BOR/)).toBeInTheDocument()
    await click('Create product')
    expect(await screen.findByText('That prefix is taken.')).toBeInTheDocument()
  })

  test('deleting asks first, then leaves without asking for the product again', async () => {
    const api = app({
      'DELETE products/3/': [[204]],
      'GET products/': [[200, { results: [], summary: { products: 0, open_errors: 0, open_tickets: 0, attention: 0 }, count: 0, page: 1, pages: 1 }]],
    })
    const router = open('/products/3')
    await click('Delete product')
    expect(api.sent()).not.toContain('DELETE products/3/')
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete product' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/products'))
    await screen.findByText('No products yet')
    expect(count(api.sent(), 'GET products/3/')).toBe(1)
  })

  test('a developer sees no manage buttons', async () => {
    app({ 'GET session/': [[200, as('developer')]], 'GET products/3/': [[200, { ...readOnly, permissions: { ...readOnly.permissions, can_manage_keys: true } }]] })
    open('/products/3')
    await button('Add release')
    expect(screen.queryByRole('button', { name: 'Delete product' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit product' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Access and hosting' })).not.toBeInTheDocument()
  })
})

describe('a project', () => {
  test('shows no change controls when can_work is false', async () => {
    app()
    open('/products/3/project')
    await screen.findByText('Nothing in the log yet.')
    await screen.findByText('No Crunch items.')
    await screen.findByText(/Tech stack: React/)
    for (const name of ['Move to another phase', 'Add to log', 'Add Crunch item', 'Edit plan'])
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument()
  })

  test('a move sends the phase and the reason, and shows the server’s refusal', async () => {
    const api = app({
      'GET products/3/lifecycle/': [[200, { ...b.lifecycle, can_work: true }]],
      'POST products/3/stage/': [[400, { code: 'invalid', message: 'Say why you are moving this project.' }]],
    })
    open('/products/3/project')
    await click('Move to another phase')
    await click('Move project')
    expect(await screen.findByText('Say why you are moving this project.')).toBeInTheDocument()
    expect(api.bodyOf('POST products/3/stage/')).toEqual({ to: 'live', reason: '' })
  })

  test('quick add sends a name alone and opens the project', async () => {
    const api = app({
      'GET projects/': [[200, { stages: [{ key: 'fe', label: 'FE' }], results: [], can_add: true }]],
      'GET tickets/people/': [[200, { people: [] }]], 'POST projects/': [[201, b.card]],
    })
    const router = open('/projects')
    await click('New project')
    await userEvent.type(await screen.findByLabelText('Name'), 'Aurora')
    await click('Create project')
    await waitFor(() => expect(router.state.location.pathname).toBe('/products/3/project'))
    expect(api.bodyOf('POST projects/')).toEqual({ name: 'Aurora' })
  })
})

describe('setup and errors', () => {
  test('a person with no company can create one and gets the new session', async () => {
    const api = app({ 'GET session/': [[200, { ...signedIn, company: null, companies: [] }]], 'POST companies/': [[201, signedIn]] })
    open('/products/3')
    await userEvent.type(await screen.findByLabelText('Company name'), 'Acme Corp')
    await click('Create company')
    await screen.findByRole('heading', { name: 'Aurora' })
    expect(api.bodyOf('POST companies/')).toEqual({ name: 'Acme Corp' })
  })

  test('adding an error that was there already says so', async () => {
    const group = { id: 4, occurrence_count: 2 }
    const api = app({
      'GET errors/': [[200, { results: [], count: 0, open_count: 0, regressed_count: 0, page: 1, pages: 1 }]],
      'GET tickets/filters/': [[200, { products: [{ id: 3, name: 'Aurora' }], assignees: [] }]],
      'POST errors/': [[200, group]], 'GET errors/4/': [[404, { message: 'Not found.' }]], 'GET errors/4/occurrences/': [[404, { message: 'Not found.' }]],
    })
    open('/errors?product=3')
    await click('Add error')
    await userEvent.type(await screen.findByLabelText('Title'), 'Boom')
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add error' }))
    expect(await screen.findByText(/was there already/)).toBeInTheDocument()
    expect(api.bodyOf('POST errors/')).toMatchObject({ product_id: 3, title: 'Boom', severity: 'medium', environment: 'production' })
  })

  test('the audit filters keep the server’s names', async () => {
    const api = app({ 'GET audit/': [[200, { results: [], stats: { total: 0, today: 0, actors: 0, security: 0 }, members: [], event_types: [], count: 0, page: 1, pages: 1 }]] })
    open('/audit')
    await screen.findByText('Nothing in the log yet')
    await click('Add filter')
    await click('Category')
    await click('Security')
    await waitFor(() => expect(api.sent()).toContain('GET audit/?category=security'))
  })
})

describe('the live socket', () => {
  type Fake = { onopen?: () => void; onmessage?: (e: { data: string }) => void; onclose?: (e: { code: number }) => void }
  const socket = () => {
    const sockets: Fake[] = []
    vi.stubGlobal('WebSocket', class {
      static OPEN = 1
      readyState = 3
      constructor() { sockets.push(this as Fake) }
      send() {}
      close() {}
    })
    return sockets
  }
  const connected = async (sockets: Fake[]) => {
    await screen.findByRole('heading', { name: 'Aurora' })
    await waitFor(() => expect(sockets.length).toBeGreaterThan(0))
    return sockets.at(-1)!
  }
  const say = (to: Fake, message: object) => act(() => to.onmessage!({ data: JSON.stringify(message) }))

  test('lists who is online as the socket says', async () => {
    const sockets = socket()
    app()
    open('/products/3')
    const live = await connected(sockets)
    const row = { user_id: 9, name: 'Dev Rao', status: 'online', activity: 'Viewing ticket #4', ticket_id: 4, clocked_in_at: null, tickets_in_progress: 2 }
    say(live, { event: 'presence', users: [row, { ...row, user_id: 10, name: 'Ann Lee', status: 'away', activity: 'Away from the keyboard', ticket_id: null }] })
    await userEvent.click(await screen.findByRole('button', { name: 'Who is online: 1' }))
    expect(await screen.findByRole('link', { name: 'Viewing ticket #4' })).toHaveAttribute('href', '/tickets/4')
    expect(screen.getByRole('region', { name: 'Away' })).toHaveTextContent('Ann Lee')
    expect(screen.getByText('Live')).toBeInTheDocument()
  })

  test('puts a pushed notification in the bell without asking the server', async () => {
    const sockets = socket()
    const api = app({ 'GET notifications/': [[200, { results: [], unread: 0, count: 0, page: 1, pages: 1 }]] })
    open('/products/3')
    const live = await connected(sockets)
    const bell = await screen.findByRole('button', { name: 'Notifications' })
    await waitFor(() => expect(api.sent().filter((s) => s.startsWith('GET notifications/'))).toHaveLength(1))
    await new Promise((done) => setTimeout(done, 20))
    say(live, { event: 'notification', unread: 1, notification: { id: 5, kind: 'system', title: 'Dev assigned you a ticket', body: '', url: '/notifications/5/open/', to: '/tickets/4/', actor: '', read: false, created_at: '2026-11-26T04:50:00Z' } })
    await waitFor(() => expect(bell).toHaveAccessibleName('Notifications, 1 unread'))
    expect(screen.getByText('Dev assigned you a ticket')).toBeInTheDocument()
    expect(api.sent().filter((s) => s.startsWith('GET notifications/'))).toHaveLength(1)
  })

  test('only retries the socket when it drops, and never polls', async () => {
    const sockets = socket()
    const api = app()
    open('/products/3')
    const live = await connected(sockets)
    act(() => live.onclose!({ code: 1006 }))
    await waitFor(() => expect(sockets.length).toBeGreaterThan(1), { timeout: 3000 })
    expect(api.sent()).not.toContain('POST presence/beat/')
  })

  test('does not carry on when the server refuses the person', async () => {
    const sockets = socket()
    app()
    open('/products/3')
    const live = await connected(sockets)
    act(() => live.onclose!({ code: 4401 }))
    await new Promise((done) => setTimeout(done, 1200))
    expect(sockets).toHaveLength(1)
  })
})
