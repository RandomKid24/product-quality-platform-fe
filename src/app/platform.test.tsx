import { focusManager } from '@tanstack/react-query'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import * as p from '@/test/platform'
import { open, server, type Answer } from '@/test/server'
import { signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const app = (more: Record<string, Answer[]> = {}) =>
  server({
    'GET session/': [[200, p.admin]], 'GET meta/': [[200, meta]], 'GET app-users/': [[200, p.userList]],
    [`GET app-users/${p.ID}/`]: [[200, p.userPage]], 'GET app-users/cards/': [[200, p.byPerson]],
    [`GET app-users/cards/${p.CARD_ID}/`]: [[200, p.cardDetail]], 'GET settings/email/': [[200, p.mail]], 'GET servers/': [[200, { results: [p.shared] }]],
    ...more,
  })
const only = (sent: string[], start: string) => sent.filter((s) => s.startsWith(start))
const pause = () => new Promise((done) => setTimeout(done, 450))
const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))
const confirm = async (name: string) => userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name }))

describe('who may open them', () => {
  test.each(['/app-users', '/app-users/cards', `/app-users/cards/${p.CARD_ID}`, `/app-users/${p.ID}`, '/app-users/scan-quality', '/settings/email'])(
    '%s asks for nothing private without platform_admin', async (path) => {
      const api = app({ 'GET session/': [[200, signedIn]] })
      open(path)
      expect(await screen.findByText('Only owners and admins of the main company can open this.')).toBeInTheDocument()
      expect(api.sent().filter((s) => /app-users|settings/.test(s))).toEqual([])
      // The group is closed on a page it does not hold, so open it before looking.
      await click('System')
      expect(screen.queryByRole('link', { name: 'App users' })).not.toBeInTheDocument()
      expect(screen.queryByRole('link', { name: 'Email settings' })).not.toBeInTheDocument()
      expect(screen.getAllByRole('link', { name: 'Servers' }).length).toBeGreaterThan(0)
    })

  test('a 403 shows "No access", not the sign-in page', async () => {
    app({ 'GET app-users/': [[403, { code: 'forbidden', message: 'Not yours.' }]] })
    const router = open('/app-users')
    expect(await screen.findByText('No access')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/app-users')
  })

  test('shows the menu links to a platform admin', async () => {
    app()
    open('/app-users')
    expect((await screen.findAllByRole('link', { name: 'App users' })).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: 'Email settings' }).length).toBeGreaterThan(0)
  })
})

describe('saved cards', () => {
  test('asks once, loads no card ahead, and does not ask again when the window gets focus', async () => {
    const api = app()
    open('/app-users/cards')
    const person = await screen.findByRole('link', { name: 'Pat Rao' })
    await userEvent.hover(person)
    focusManager.setFocused(false)
    focusManager.setFocused(true)
    await pause()
    focusManager.setFocused(undefined)
    expect(only(api.sent(), 'GET app-users/cards')).toEqual(['GET app-users/cards/'])
  })

  test('searches once for what was typed', async () => {
    const api = app()
    open('/app-users/cards')
    await screen.findByRole('link', { name: 'Pat Rao' })
    await userEvent.type(screen.getByRole('searchbox'), 'sam')
    await pause()
    expect(only(api.sent(), 'GET app-users/cards')).toEqual(['GET app-users/cards/', 'GET app-users/cards/?q=sam'])
  })

  test('does not retry a failed look', async () => {
    const api = app({ 'GET app-users/cards/': [[500, { message: 'Broke.' }]] })
    open('/app-users/cards')
    expect(await screen.findByText('Broke.')).toBeInTheDocument()
    await pause()
    expect(only(api.sent(), 'GET app-users/cards')).toHaveLength(1)
  })

  test('marks merged cards, sends the filters to the export, and opens one card only when asked', async () => {
    const api = app({ 'GET app-users/cards/': [[200, p.allCards]] })
    open('/app-users/cards?view=cards&multi=1')
    expect(await screen.findByText('Merged')).toBeInTheDocument()
    expect(screen.getByText('Buyer · <b>Orbit</b>')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Export CSV' })).toHaveAttribute('href', '/api/web/v1/app-users/cards/export/?view=cards&multi=1')
    expect(only(api.sent(), `GET app-users/cards/${p.CARD_ID}`)).toEqual([])
    await userEvent.click(screen.getByRole('link', { name: 'Sam Lee' }))
    expect(await screen.findByText('Met at <script>stall 4</script>')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /javascript/ })).not.toBeInTheDocument()
    expect(only(api.sent(), `GET app-users/cards/${p.CARD_ID}`)).toHaveLength(1)
    expect(screen.getByRole('link', { name: /All their cards \(1 more\)/ })).toBeInTheDocument()
  })

  test('switching company does not look at the cards again', async () => {
    const other = { ...signedIn, company: signedIn.companies[1]! }
    const api = app({ 'POST session/company/': [[200, other]], 'GET home/': [[500, { message: 'x' }]], 'GET tickets/': [[500, { message: 'x' }]] })
    open('/app-users/cards')
    await screen.findByRole('link', { name: 'Pat Rao' })
    await userEvent.click(screen.getByRole('button', { name: /Acme Corp/ }))
    await userEvent.click(await screen.findByRole('menuitem', { name: /Beta Labs/ }))
    await waitFor(() => expect(screen.queryByRole('link', { name: 'App users' })).not.toBeInTheDocument())
    await pause()
    expect(only(api.sent(), 'GET app-users/cards')).toHaveLength(1)
  })
})

test('switching the card view starts with an empty search', async () => {
  const api = app({ 'GET app-users/cards/': [[200, p.allCards]] })
  const router = open('/app-users/cards?view=cards&q=sam')
  await screen.findByRole('link', { name: 'Sam Lee' })
  await click('By person')
  await waitFor(() => expect(router.state.location.search).toBe(''))
  expect(api.sent()).not.toContain('GET app-users/cards/?q=sam')
})

describe('app users', () => {
  test('lists them without loading their picture', async () => {
    app()
    open('/app-users?status=active')
    expect(await screen.findByRole('link', { name: 'Pat <i>Rao</i>' })).toBeInTheDocument()
    expect(screen.getByText('Never signed in')).toBeInTheDocument()
    expect(document.querySelector('img[src*="pictures.example.com"]')).toBeNull()
    expect(screen.getByRole('link', { name: 'Export CSV' })).toHaveAttribute('href', '/api/web/v1/app-users/export/?status=active')
  })

  test.each([
    ['active', ['Force sign out', 'Revoke access', 'Delete user', 'Delete permanently']],
    ['revoked', ['Force sign out', 'Restore access', 'Delete user', 'Delete permanently']],
    ['deleted', ['Force sign out', 'Delete permanently']],
  ] as const)('offers the right actions to a %s user', async (status, wanted) => {
    app({ [`GET app-users/${p.ID}/`]: [[200, { ...p.userPage, user: { ...p.appUser, status } }]] })
    open(`/app-users/${p.ID}`)
    await screen.findByRole('button', { name: 'Force sign out' })
    const shown = ['Force sign out', 'Restore access', 'Revoke access', 'Delete user', 'Delete permanently'].filter((name) => screen.queryByRole('button', { name }))
    expect(shown).toEqual(wanted)
  })

  test('revoking sends the reason only after confirming', async () => {
    const api = app({ [`POST app-users/${p.ID}/revoke/`]: [[200, { ...p.appUser, status: 'revoked' }]] })
    open(`/app-users/${p.ID}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Revoke access' }))
    expect(only(api.sent(), 'POST')).toEqual([])
    await userEvent.type(screen.getByRole('textbox', { name: 'Reason (optional)' }), 'Spam')
    await click('Revoke')
    await waitFor(() => expect(api.bodyOf(`POST app-users/${p.ID}/revoke/`)).toEqual({ reason: 'Spam' }))
  })

  test('a 409 reloads the person', async () => {
    const api = app({ [`POST app-users/${p.ID}/delete/`]: [[409, { code: 'conflict', message: 'That user is already deleted.' }]] })
    open(`/app-users/${p.ID}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Delete user' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('This cannot be undone.')
    await confirm('Delete user')
    expect(await screen.findByText('That user is already deleted.')).toBeInTheDocument()
    await waitFor(() => expect(only(api.sent(), `GET app-users/${p.ID}/`)).toHaveLength(2))
  })

  test('deleting permanently warns, leaves the page and does not ask for the person again', async () => {
    const api = app({ [`POST app-users/${p.ID}/purge/`]: [[204]] })
    const router = open(`/app-users/${p.ID}`)
    await userEvent.click(await screen.findByRole('button', { name: 'Delete permanently' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('This cannot be undone.')
    await confirm('Delete permanently')
    await waitFor(() => expect(router.state.location.pathname).toBe('/app-users'))
    await pause()
    expect(only(api.sent(), `GET app-users/${p.ID}/`)).toHaveLength(1)
  })
})

test('compare says better or worse in words and shows missing figures', async () => {
  const api = app({ 'GET app-users/scan-quality/': [[200, p.compared]] })
  open('/app-users/scan-quality?view=compare&a=1.0&b=1.1')
  const table = await screen.findByRole('table', { name: 'Versions side by side' })
  expect(table).toHaveTextContent('-10 points')
  expect(within(table).getByText('Better')).toBeInTheDocument()
  expect(within(table).getAllByText('Not reported').length).toBeGreaterThan(0)
  expect(api.sent()).toContain('GET app-users/scan-quality/?view=compare&a=1.0&b=1.1')
})

describe('email settings', () => {
  const box = (name: string) => screen.getByLabelText(name, { selector: 'input' })

  test('never fills the key, and a blank one keeps it', async () => {
    const api = app({ 'PUT settings/email/': [[200, p.mail]] })
    open('/settings/email')
    expect(await screen.findByText('Blank keeps the saved key.')).toBeInTheDocument()
    expect(box('API key')).toHaveValue('')
    await userEvent.clear(box('Mailbox ID'))
    await userEvent.type(box('Mailbox ID'), 'box2')
    await click('Save settings')
    await waitFor(() => expect(api.bodyOf('PUT settings/email/')).toEqual({ api_url: p.mail.api_url, mailbox_id: 'box2', from_address: 'crm@example.com', api_key: '' }))
  })

  test('a new URL needs the key again, and nothing is sent without it', async () => {
    const api = app()
    open('/settings/email')
    await screen.findByText('Blank keeps the saved key.')
    await userEvent.type(box('API URL'), '2')
    await click('Save settings')
    expect(await screen.findByText('Enter the API key again to change the API URL.')).toBeInTheDocument()
    expect(only(api.sent(), 'PUT')).toEqual([])
  })

  test('shows field errors, keeps what was typed, and clears the key once saved', async () => {
    app({ 'PUT settings/email/': [[400, { code: 'invalid', message: 'Check the fields.', fields: { mailbox_id: ['Enter the mailbox ID'] } }], [200, p.mail]] })
    open('/settings/email')
    await screen.findByText('Blank keeps the saved key.')
    await userEvent.type(box('API key'), 'secret-key')
    await click('Save settings')
    expect(await screen.findByText('Enter the mailbox ID')).toBeInTheDocument()
    expect(box('API key')).toHaveValue('secret-key')
    await click('Save settings')
    await waitFor(() => expect(box('API key')).toHaveValue(''))
    expect(JSON.stringify(localStorage)).not.toContain('secret-key')
  })

  test('shows why a test failed', async () => {
    app({ 'POST settings/email/test/': [[400, { code: 'test_failed', message: 'Test failed: Could not reach Mailflare.' }]] })
    open('/settings/email')
    await userEvent.click(await screen.findByRole('button', { name: 'Send me a test email' }))
    expect(await screen.findByText('Test failed: Could not reach Mailflare.')).toBeInTheDocument()
  })

  test('says where the test email went', async () => {
    app({ 'POST settings/email/test/': [[200, { message: 'Test email sent to ann@example.com.' }]] })
    open('/settings/email')
    await userEvent.click(await screen.findByRole('button', { name: 'Send me a test email' }))
    expect(await screen.findByText('Test email sent to ann@example.com.')).toBeInTheDocument()
  })

  test('confirms before removing', async () => {
    const api = app({ 'DELETE settings/email/': [[204]] })
    open('/settings/email')
    await userEvent.click(await screen.findByRole('button', { name: 'Remove saved settings' }))
    expect(only(api.sent(), 'DELETE')).toEqual([])
    await confirm('Remove settings')
    await waitFor(() => expect(only(api.sent(), 'DELETE')).toEqual(['DELETE settings/email/']))
  })
})

describe('servers', () => {
  test('adds one, and the password is gone afterwards', async () => {
    const api = app({ 'POST servers/': [[201, p.shared]] })
    open('/servers')
    await userEvent.click(await screen.findByRole('button', { name: 'Add server' }))
    const form = within(await screen.findByRole('dialog'))
    await userEvent.type(form.getByLabelText('Name'), 'Edge')
    await userEvent.type(form.getByLabelText('Host'), 'edge.example.com')
    await userEvent.type(form.getByLabelText('Username'), 'deploy')
    await userEvent.type(form.getByLabelText('Password', { selector: 'input' }), ' pass word ')
    await userEvent.click(form.getByRole('button', { name: 'Add server' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(api.bodyOf('POST servers/').password).toBe(' pass word ')
    expect(screen.getByText('Password saved')).toBeInTheDocument()
    await click('Add server')
    expect(within(await screen.findByRole('dialog')).getByLabelText('Password', { selector: 'input' })).toHaveValue('')
  })

  test('warns which projects lose their server', async () => {
    const api = app({ 'DELETE servers/3/': [[204]] })
    open('/servers')
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Edge' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('These projects will no longer have a server: Shop.')
    await confirm('Delete server')
    await waitFor(() => expect(api.sent()).toContain('DELETE servers/3/'))
  })

  test('has an empty state', async () => {
    app({ 'GET servers/': [[200, { results: [] }]] })
    open('/servers')
    expect(await screen.findByText('No servers yet')).toBeInTheDocument()
  })
})
