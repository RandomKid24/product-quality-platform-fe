import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { open, server, type Answer } from '@/test/server'
import { signedIn } from '@/test/session'

const signedOut: Answer = [401, { code: 'not_authenticated', message: 'Sign in to continue.' }]
const removed = { code: 'no_workspace', message: 'You are not part of any workspace.' }

async function fillAndSubmit(username = 'ann@example.com', password = 'secret') {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Email or username'), username)
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('sign in', () => {
  test('asks the session once, and does not send an empty form', async () => {
    const api = server({ 'GET session/': [signedOut] })
    open('/tickets')
    await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('Enter your email or username.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email or username')).toHaveAccessibleDescription('Enter your email or username.')
    expect(api.sent()).toEqual(['GET session/'])
  })

  test('success returns to the page asked for', async () => {
    const api = server({ 'GET session/': [signedOut], 'POST session/login/': [[200, signedIn]] })
    const router = open('/tickets?status=open')
    await fillAndSubmit()
    expect(await screen.findByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(router.state.location.pathname + router.state.location.search).toBe('/tickets?status=open')
    expect(screen.getByRole('button', { name: 'Company: Acme Corp' })).toBeInTheDocument()
    expect(api.bodyOf('POST session/login/')).toEqual({ username: 'ann@example.com', password: 'secret' })
  })

  test.each([
    [400, 'invalid_credentials', 'Incorrect username or password.'],
    [400, 'no_workspace', 'You are not part of any workspace.'],
    [429, 'too_many_attempts', 'Too many failed attempts. Wait 15 minutes and try again.'],
    [429, 'rate_limited', 'Too many requests. Wait a moment and try again.'],
  ])("%i %s shows the server's message", async (status, code, message) => {
    server({ 'GET session/': [signedOut], 'POST session/login/': [[status, { code, message }]] })
    const router = open('/login')
    await fillAndSubmit()
    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })

  test('shows field errors from the server on their fields', async () => {
    server({
      'GET session/': [signedOut],
      'POST session/login/': [[400, { code: 'invalid', message: 'Check the highlighted fields.', fields: { password: ['This field is required.'] } }]],
    })
    open('/login')
    await fillAndSubmit()
    await waitFor(() => expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('This field is required.'))
  })

  test('an already signed-in person skips the login page', async () => {
    server({ 'GET session/': [[200, signedIn]] })
    const router = open('/login')
    await screen.findByRole('navigation', { name: 'Main' })
    expect(router.state.location.pathname).toBe('/home')
  })

  test('shows why a removed person was signed out', async () => {
    server({ 'GET session/': [[401, removed]] })
    open('/tickets')
    expect(await screen.findByText(removed.message)).toBeInTheDocument()
  })
})

describe('entry pass', () => {
  test('fills in from an email', async () => {
    server({ 'GET session/': [signedOut] })
    open('/login')
    await userEvent.type(await screen.findByLabelText('Email or username'), 'priya.sharma@acme.com')
    expect(screen.getByText('Priya Sharma')).toBeInTheDocument()
    expect(screen.getByText('acme.com')).toBeInTheDocument()
  })

  test('works with a username, and shows no made-up company domain', async () => {
    server({ 'GET session/': [signedOut] })
    open('/login')
    await userEvent.type(await screen.findByLabelText('Email or username'), 'owner')
    expect(screen.getByText('Owner')).toBeInTheDocument()
    expect(screen.getByText('Username')).toBeInTheDocument()
  })

  test('suggests a fix for a mistyped email domain', async () => {
    server({ 'GET session/': [signedOut] })
    open('/login')
    const field = await screen.findByLabelText('Email or username')
    await userEvent.type(field, 'ann@gmial.com')
    await userEvent.click(screen.getByRole('button', { name: 'ann@gmail.com' }))
    expect(field).toHaveValue('ann@gmail.com')
    expect(screen.getByLabelText('Password')).toHaveFocus()
  })

  test('the pass can be grabbed and tilted', async () => {
    server({ 'GET session/': [signedOut] })
    open('/login')
    const pass = await screen.findByTestId('pass')
    await userEvent.pointer([{ keys: '[MouseLeft>]', target: pass, coords: { clientX: 0, clientY: 100 } }, { coords: { clientX: 80, clientY: 100 } }])
    expect(pass.style.transform).toMatch(/rotate\(-?[1-9]/)
    await userEvent.pointer({ keys: '[/MouseLeft]' })
  })

  test('is stamped when refused, and the stamp resets on the next edit', async () => {
    server({ 'GET session/': [signedOut], 'POST session/login/': [[400, { code: 'invalid_credentials', message: 'Incorrect username or password.' }]] })
    open('/login')
    await fillAndSubmit()
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect username or password.')
    expect(screen.getByTestId('pass-stamp')).toHaveTextContent('Not admitted')
    await userEvent.type(screen.getByLabelText('Password'), 'x')
    expect(screen.getByTestId('pass-stamp')).toHaveTextContent('Not signed in')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('is stamped admitted before the app opens', async () => {
    server({ 'GET session/': [signedOut], 'POST session/login/': [[200, signedIn]] })
    open('/login')
    await fillAndSubmit()
    await waitFor(() => expect(screen.getByTestId('pass-stamp')).toHaveTextContent('Admitted'))
    expect(screen.getByRole('button', { name: 'Signed in' })).toBeDisabled()
    expect(await screen.findByRole('navigation', { name: 'Main' }, { timeout: 2000 })).toBeInTheDocument()
  })

  test('offers nothing the server cannot do', async () => {
    server({ 'GET session/': [signedOut] })
    open('/login')
    await screen.findByLabelText('Email or username')
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.queryByText(/forgot password/i)).not.toBeInTheDocument()
  })
})

describe('signed in', () => {
  test('switches company', async () => {
    const beta = { ...signedIn, company: signedIn.companies[1] }
    // The session is asked for again after the switch, so the permissions are the new company's.
    const api = server({ 'GET session/': [[200, signedIn], [200, beta]], 'POST session/company/': [[200, beta]] })
    open('/tickets')
    await userEvent.click(await screen.findByRole('button', { name: 'Company: Acme Corp' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /Beta Labs/ }))
    expect(await screen.findByRole('button', { name: 'Company: Beta Labs' })).toBeInTheDocument()
    expect(api.bodyOf('POST session/company/')).toEqual({ company_id: 2 })
    await waitFor(() => expect(api.sent().filter((s) => s === 'GET session/')).toHaveLength(2))
  })

  test("a failed switch shows the server's message and keeps you in the app", async () => {
    server({ 'GET session/': [[200, signedIn]], 'POST session/company/': [[404, { code: 'not_found', message: 'Company not found.' }]] })
    open('/tickets')
    await userEvent.click(await screen.findByRole('button', { name: 'Company: Acme Corp' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /Beta Labs/ }))
    expect(await screen.findByText('Company not found.')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  })

  test('keeps the no_workspace message when another request gets it first', async () => {
    server({ 'GET session/': [[200, signedIn], signedOut], 'POST session/company/': [[401, removed]] })
    const router = open('/tickets')
    await userEvent.click(await screen.findByRole('button', { name: 'Company: Acme Corp' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /Beta Labs/ }))
    expect(await screen.findByText(removed.message)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })

  test.each([
    ['204', [204] as Answer],
    ['401 (already signed out)', signedOut],
  ])('signing out (%s) shows the login form', async (_name, answer) => {
    const api = server({ 'GET session/': [[200, signedIn], signedOut], 'POST session/logout/': [answer] })
    const router = open('/tickets')
    await userEvent.click(await screen.findByRole('button', { name: 'Account menu' }))
    expect(screen.getByText('ann@example.com')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }))
    expect(await screen.findByLabelText('Email or username')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    // The session is asked again after signing out, which also renews the CSRF cookie.
    expect(api.sent().slice(-2)).toEqual(['POST session/logout/', 'GET session/'])
  })

  test('a failed sign out says so and stays signed in', async () => {
    server({ 'GET session/': [[200, signedIn]], 'POST session/logout/': [[500, { code: 'server_error', message: 'Something went wrong on our side. Try again.' }]] })
    open('/tickets')
    await userEvent.click(await screen.findByRole('button', { name: 'Account menu' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }))
    expect(await screen.findByText('Something went wrong on our side. Try again.')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  })

  test('a person with no company is told what to do', async () => {
    server({ 'GET session/': [[200, { ...signedIn, company: null, companies: [] }]] })
    open('/tickets')
    expect(await screen.findByText('You are not part of a company yet.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Company:/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Account menu' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  })
})
