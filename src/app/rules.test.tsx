import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { pick } from '@/test/pick'
import { noRules, productPage, productPage2, quiet, rule, ruleList, teamPage, teamPage2 } from '@/test/rules'
import { open, server, type Answer } from '@/test/server'
import { permissionsFor, signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const as = (role: string) => ({ ...signedIn, company: { ...signedIn.company, role }, permissions: permissionsFor(role) })
const app = (more: Record<string, Answer[]> = {}, role = 'owner') =>
  server({
    'GET session/': [[200, as(role)]], 'GET meta/': [[200, meta]],
    'GET automation/rules/': [[200, ruleList]], 'GET automation/rules/7/': [[200, rule]],
    'GET products/?per_page=100&sort=name&page=1': [[200, productPage(1, 2)]], 'GET products/?per_page=100&sort=name&page=2': [[200, productPage2]],
    'GET team/?per_page=100&sort=name&page=1': [[200, teamPage(1, 2)]], 'GET team/?per_page=100&sort=name&page=2': [[200, teamPage2]],
    ...more,
  })
const writes = (sent: string[]) => sent.filter((s) => !s.startsWith('GET'))
const row = async (name: string) => within((await screen.findByRole('heading', { level: 2, name })).closest('li')!)

describe('rule list', () => {
  test('says what each rule does, as plain text, and shows recent activity', async () => {
    app()
    open('/automation')
    const first = await row('<b>Crash</b> watch')
    expect(first.getByText('When an error marked critical, first seen in the last 60 minutes, has happened at least 10 times: create ticket.')).toBeInTheDocument()
    expect(first.getByText('Aurora Mobile')).toBeInTheDocument()
    expect(first.getByText(/Fired 3 times, last on 20 Nov 2026/)).toBeInTheDocument()
    const second = await row('New things')
    expect(second.getByText('All products')).toBeInTheDocument()
    expect(second.getByText(/The scheduled check does not run this kind of rule yet/)).toBeInTheDocument()
    const recent = within(screen.getByRole('region', { name: 'Recent activity' }))
    expect(recent.getByRole('link', { name: /AUM-031/ })).toHaveAttribute('href', '/tickets/31')
    expect(recent.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveTextContent('Automation')
  })

  test('keeps filters, sort and page in the address', async () => {
    const api = app()
    open('/automation?q=crash&trigger=new_error&active=0&sort=fired&page=2&x=1')
    await row('New things')
    expect(api.sent()).toContain('GET automation/rules/?q=crash&trigger=new_error&active=0&sort=fired&page=2')
  })

  test('has empty and error states', async () => {
    app({ 'GET automation/rules/': [[200, noRules]] })
    open('/automation')
    expect(await screen.findByText('No rules yet')).toBeInTheDocument()
  })

  test('shows the server message when it fails', async () => {
    app({ 'GET automation/rules/': [[429, { code: 'rate_limited', message: 'Too many requests.' }]] })
    open('/automation')
    expect(await screen.findByText('Too many requests.')).toBeInTheDocument()
  })

  test('turns a rule off by sending the wanted state', async () => {
    const api = app({
      'GET automation/rules/': [[200, ruleList], [200, { ...ruleList, results: [{ ...rule, is_active: false }, quiet] }]],
      'POST automation/rules/7/toggle/': [[200, { ...rule, is_active: false }]],
    })
    open('/automation')
    const toggle = (await row('<b>Crash</b> watch')).getByRole('switch')
    expect(toggle).toBeChecked()
    await userEvent.click(toggle)
    await waitFor(() => expect(api.bodyOf('POST automation/rules/7/toggle/')).toEqual({ is_active: false }))
    await waitFor(() => expect(toggle).not.toBeChecked())
  })

  test('puts the switch back when it fails', async () => {
    app({ 'POST automation/rules/7/toggle/': [[500, { message: 'Could not save.' }]] })
    open('/automation')
    const toggle = (await row('<b>Crash</b> watch')).getByRole('switch')
    await userEvent.click(toggle)
    expect(await screen.findByText('Could not save.')).toBeInTheDocument()
    expect(toggle).toBeChecked()
  })

  test('asks before deleting', async () => {
    const api = app({ 'GET automation/rules/': [[200, ruleList], [200, { ...ruleList, results: [quiet], count: 1 }]], 'DELETE automation/rules/7/': [[204]] })
    open('/automation')
    await userEvent.click((await row('<b>Crash</b> watch')).getByRole('button', { name: 'Delete <b>Crash</b> watch' }))
    expect(writes(api.sent())).toEqual([])
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('Rule deleted.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('heading', { name: '<b>Crash</b> watch' })).not.toBeInTheDocument())
    expect(writes(api.sent())).toEqual(['DELETE automation/rules/7/'])
  })
})

describe('rule form', () => {
  const options = async (label: string) => {
    const box = await screen.findByRole('combobox', { name: label })
    await waitFor(() => expect(box).toBeEnabled())
    box.focus()
    await userEvent.keyboard('{Enter}')
    const names = (await screen.findAllByRole('option')).map((o) => o.textContent)
    await userEvent.keyboard('{Escape}')
    return names
  }

  test('loads every page of products and people, and offers All products to owners', async () => {
    app()
    open('/automation/new')
    expect(await options('Product')).toEqual(['All products', 'Aurora Mobile', 'Billing'])
    expect(await options('Assign the ticket to')).toEqual(['Nobody', 'Asha K', 'Sam P'])
  })

  test('does not offer All products to other roles', async () => {
    app({}, 'developer')
    open('/automation/new')
    expect(await options('Product')).toEqual(['Aurora Mobile', 'Billing'])
  })

  test('checks name, product and the time window before sending', async () => {
    const api = app()
    open('/automation/new')
    const window_ = await screen.findByLabelText('Time window in minutes')
    await userEvent.clear(window_)
    await userEvent.type(window_, '525601')
    await userEvent.click(screen.getByRole('button', { name: 'Create rule' }))
    expect(await screen.findByText('Enter a name.')).toBeInTheDocument()
    expect(screen.getByText('Choose a product.')).toBeInTheDocument()
    expect(screen.getByText('Use a whole number from 1 to 525600.')).toBeInTheDocument()
    expect(writes(api.sent())).toEqual([])
  })

  test('creates a rule with null for All products and nobody', async () => {
    const api = app({ 'POST automation/rules/': [[201, rule]] })
    const router = open('/automation/new')
    await userEvent.type(await screen.findByLabelText('Name'), 'Watch')
    await pick('Product', 'All products')
    await userEvent.click(screen.getByRole('button', { name: 'Create rule' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/automation'))
    expect(api.bodyOf('POST automation/rules/')).toEqual({
      name: 'Watch', product: null, trigger_type: 'error_threshold', severity: '', threshold_count: 10, window_minutes: 60, action: 'create_ticket', assign_to: null, is_active: true,
    })
  })

  test('sends only the changed fields and shows field errors', async () => {
    const api = app({ 'PATCH automation/rules/7/': [[400, { code: 'invalid', message: 'Check the highlighted fields.', fields: { threshold_count: ['Too small.'] } }], [200, rule]] })
    const router = open('/automation/7/edit')
    const count = await screen.findByLabelText('Number of times')
    await userEvent.clear(count)
    await userEvent.type(count, '25')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Too small.')).toBeInTheDocument()
    expect(api.bodyOf('PATCH automation/rules/7/')).toEqual({ threshold_count: 25 })
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/automation'))
  })

  test('saving with no change sends nothing', async () => {
    const api = app()
    const router = open('/automation/7/edit')
    await userEvent.click(await screen.findByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/automation'))
    expect(writes(api.sent())).toEqual([])
  })

  test('a missing rule says so', async () => {
    app({ 'GET automation/rules/7/': [[404, { code: 'not_found', message: 'Not found.' }]] })
    open('/automation/7/edit')
    expect(await screen.findByText('Rule not found')).toBeInTheDocument()
  })
})
