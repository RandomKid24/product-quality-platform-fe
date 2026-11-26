import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { connected, profile, switches } from '@/test/profile'
import { signedIn } from '@/test/session'
import { open, server, type Answer } from '@/test/server'

const app = (more: Record<string, Answer[]> = {}) =>
  server({
    'GET session/': [[200, signedIn]], 'GET profile/': [[200, profile]],
    'GET profile/notifications/': [[200, switches]], 'GET profile/apps/': [[200, connected]], ...more,
  })
const writes = (sent: string[]) => sent.filter((s) => !s.startsWith('GET'))
const region = async (name: string) => within(await screen.findByRole('region', { name }))
const field = async (name: string) => (await region('Your details')).findByLabelText(name)
const save = async () => (await region('Your details')).getByRole('button', { name: 'Save changes' })

describe('profile details', () => {
  test('is reached from the account menu', async () => {
    app({ 'GET todos/': [[200, { todos: [] }]] })
    const router = open('/home')
    await userEvent.click(await screen.findByRole('button', { name: 'Account menu' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Your profile' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/profile'))
  })

  test('shows the username as read only, with activity as plain text', async () => {
    app()
    open('/profile')
    const username = await field('Username')
    expect(username).toHaveValue('asha.k')
    expect(username).toHaveAttribute('readonly')
    const activity = await region('Your activity')
    expect(activity.getByText('2h 30m')).toBeInTheDocument()
    expect(activity.getByText('4-day on-time streak')).toBeInTheDocument()
    expect(activity.getByText('Created <b>AUM-001</b>')).toBeInTheDocument()
    expect(activity.getByText('1 year with Acme this week. Thank you!')).toBeInTheDocument()
  })

  test('sends only the fields that changed', async () => {
    const api = app({ 'PATCH profile/': [[200, { ...profile, name: 'Asha K', last_name: 'K' }]] })
    open('/profile')
    const last = await field('Last name')
    expect(await save()).toBeDisabled()
    await userEvent.clear(last)
    await userEvent.type(last, 'K ')
    await userEvent.click(await save())
    await waitFor(() => expect(api.bodyOf('PATCH profile/')).toEqual({ last_name: 'K' }))
    expect(await screen.findByText('Profile saved.')).toBeInTheDocument()
    await waitFor(async () => expect(await save()).toBeDisabled())
    expect(last).toHaveValue('K')
    // The name in the account menu follows without asking for the session again.
    expect(api.sent().filter((s) => s === 'GET session/')).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Account menu' }))
    expect(await screen.findByText('Asha K')).toBeInTheDocument()
  })

  test("shows the server's message next to the field and keeps what was typed", async () => {
    app({ 'PATCH profile/': [[400, { code: 'invalid', message: 'Check the highlighted fields.', fields: { email: ['A user with this email already exists.'] } }]] })
    open('/profile')
    const email = await field('Email')
    await userEvent.clear(email)
    await userEvent.type(email, 'taken@example.com{Enter}')
    expect(await screen.findByText('A user with this email already exists.')).toBeInTheDocument()
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveValue('taken@example.com')
  })

  test('has an error state with a retry', async () => {
    app({ 'GET profile/': [[429, { code: 'rate_limited', message: 'Too many requests.' }], [200, profile]] })
    open('/profile')
    expect(await screen.findByText('Too many requests.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Try again/ }))
    expect(await field('Username')).toHaveValue('asha.k')
  })

  test('403 shows the no access screen', async () => {
    app({ 'GET profile/': [[403, { code: 'no_company', message: 'Choose a company first.' }]] })
    open('/profile')
    expect(await screen.findByRole('heading', { name: 'No access' })).toBeInTheDocument()
  })
})

describe('notification switches', () => {
  const toggle = async (name: string) => (await region('Notifications')).findByRole('switch', { name })

  test('a locked switch cannot be changed', async () => {
    app()
    open('/profile')
    expect(await toggle('System')).toBeDisabled()
    expect(await toggle('System')).toBeChecked()
    expect((await region('Notifications')).getByText('Always on')).toBeInTheDocument()
  })

  test('sends the new state and keeps it', async () => {
    const after = { kinds: switches.kinds.map((k) => (k.kind === 'leave' ? { ...k, enabled: true } : k)) }
    const api = app({ 'POST profile/notifications/': [[200, after]] })
    open('/profile')
    await userEvent.click(await toggle('Leave'))
    await waitFor(() => expect(api.bodyOf('POST profile/notifications/')).toEqual({ kind: 'leave', enabled: true }))
    await waitFor(async () => expect(await toggle('Leave')).toBeEnabled())
    expect(await toggle('Leave')).toBeChecked()
  })

  test('a failed save puts the switch back and says why', async () => {
    app({ 'POST profile/notifications/': [[500, { message: 'Could not save that.' }]] })
    open('/profile')
    await userEvent.click(await toggle('Tickets'))
    expect(await screen.findByText('Could not save that.')).toBeInTheDocument()
    await waitFor(async () => expect(await toggle('Tickets')).toBeEnabled())
    expect(await toggle('Tickets')).toBeChecked()
  })
})

describe('connected apps', () => {
  const apps = () => region('Connected apps')

  test('lists them, leaving out what the server does not know', async () => {
    app()
    open('/profile')
    const items = await (await apps()).findAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Signed in 1 Nov 2026')
    expect(items[0]).toHaveTextContent('from 10.0.0.1')
    expect(items[1]).toHaveTextContent('Not used yet')
    expect(items[1]!.textContent).not.toMatch(/null|Expires|from/)
  })

  test('has an empty state', async () => {
    app({ 'GET profile/apps/': [[200, { apps: [] }]] })
    open('/profile')
    expect(await screen.findByText('No connected apps')).toBeInTheDocument()
  })

  test('asks before signing an app out', async () => {
    const api = app({ 'GET profile/apps/': [[200, connected], [200, { apps: [connected.apps[1]] }]], 'DELETE profile/apps/9/': [[204]] })
    open('/profile')
    await userEvent.click(await (await apps()).findByRole('button', { name: 'Sign out CardSnap' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(writes(api.sent())).toEqual([])
    await userEvent.click(dialog.getByRole('button', { name: 'Sign out app' }))
    expect(await screen.findByText('CardSnap was signed out.')).toBeInTheDocument()
    expect(writes(api.sent())).toEqual(['DELETE profile/apps/9/'])
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Connected apps' })).toHaveFocus())
  })

  test('signing out the last app still says so', async () => {
    app({ 'GET profile/apps/': [[200, { apps: [connected.apps[0]] }], [200, { apps: [] }]], 'DELETE profile/apps/9/': [[204]] })
    open('/profile')
    await userEvent.click(await (await apps()).findByRole('button', { name: 'Sign out CardSnap' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sign out app' }))
    expect(await screen.findByText('CardSnap was signed out.')).toBeInTheDocument()
    expect(screen.getByText('No connected apps')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Connected apps' })).toHaveFocus())
  })

  test('cancel sends nothing', async () => {
    const api = app()
    open('/profile')
    await userEvent.click(await (await apps()).findByRole('button', { name: 'Sign out CardSnap' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    expect(writes(api.sent())).toEqual([])
  })
})
