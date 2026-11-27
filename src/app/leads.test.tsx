import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { formatMoney } from '@/lib/format'
import { board, detail, HOOK, lead, noBoard, project, submission, website, won } from '@/test/leads'
import { pick } from '@/test/pick'
import { open, server, type Answer } from '@/test/server'
import { permissionsFor, signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const as = (role: string) => ({ ...signedIn, company: { ...signedIn.company, role }, permissions: permissionsFor(role) })
const app = (more: Record<string, Answer[]> = {}, role = 'owner') =>
  server({
    'GET session/': [[200, as(role)]], 'GET meta/': [[200, meta]], 'GET leads/': [[200, board]],
    'GET leads/11/': [[200, detail()]], 'GET leads/12/': [[200, detail(won)]], 'GET leads/13/': [[200, detail(project)]],
    'GET leads/14/': [[200, { ...detail(submission), logs: [] }]], 'GET leads/website/': [[200, website]], ...more,
  })
const writes = (sent: string[]) => sent.filter((s) => !s.startsWith('GET'))
const NAME = 'Meera <i>Shah</i>'
const column = async (name: string) => within(await screen.findByRole('region', { name }))
const dialog = async () => within(await screen.findByRole('dialog'))
const menu = async (button: string, item: string) => {
  await userEvent.click(await screen.findByRole('button', { name: button }))
  await userEvent.click(await screen.findByRole('menuitem', { name: item }))
}

test('money is grouped the Indian way without turning it into a number', () => {
  expect(formatMoney('0.00')).toBe('₹0.00')
  expect(formatMoney('999')).toBe('₹999')
  expect(formatMoney('125000.00')).toBe('₹1,25,000.00')
  expect(formatMoney('12500000.50')).toBe('₹1,25,00,000.50')
  expect(formatMoney('-1234.5')).toBe('-₹1,234.5')
  expect(formatMoney('99999999999999999.99')).toBe('₹99,99,99,99,99,99,99,999.99')
})

describe('menu', () => {
  test('shows Leads to owners and admins only', async () => {
    app()
    open('/leads')
    await column('Estimation')
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveTextContent('Leads')
  })

  test('hides Leads from other roles and shows 403 as no access', async () => {
    app({ 'GET leads/': [[403, { code: 'forbidden', message: 'Owners and admins only.' }]] }, 'developer')
    open('/leads')
    expect(await screen.findByRole('heading', { name: 'No access' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Leads' })).not.toBeInTheDocument()
  })
})

describe('board', () => {
  test('keeps the server column order, counts and totals, with plain text cards', async () => {
    app()
    open('/leads')
    const wonColumn = await column('Won')
    expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual(board.columns.map((c) => c.label))
    expect(wonColumn.getByText('2')).toBeInTheDocument()
    expect(wonColumn.getByText('₹2,50,00,001.00')).toBeInTheDocument()
    expect((await column('Estimation')).getByRole('link', { name: NAME })).toHaveAttribute('href', '/leads/11')
    expect(wonColumn.queryByRole('button', { name: 'Move Already Project' })).not.toBeInTheDocument()
  })

  test('has empty and error states', async () => {
    app({ 'GET leads/': [[200, noBoard]] })
    open('/leads')
    expect(await screen.findByText('No leads yet')).toBeInTheDocument()
  })

  test('shows the server message when it fails', async () => {
    app({ 'GET leads/': [[429, { code: 'rate_limited', message: 'Too many requests.' }]] })
    open('/leads')
    expect(await screen.findByText('Too many requests.')).toBeInTheDocument()
  })

  test('a move needs a reason, and an amount for Won', async () => {
    const api = app({ 'POST leads/11/status/': [[200, { ...lead, status: 'won' }]] })
    open('/leads')
    await menu(`Move ${NAME}`, 'Won')
    const box = await dialog()
    await userEvent.click(box.getByRole('button', { name: 'Move' }))
    expect(await box.findByText('Say why you are moving this lead.')).toBeInTheDocument()
    expect(box.getByText('Enter the amount.')).toBeInTheDocument()
    expect(writes(api.sent())).toEqual([])
    await userEvent.type(box.getByLabelText('Reason'), 'Signed')
    await userEvent.type(box.getByLabelText('Amount it was won for'), '1,25,000')
    await userEvent.click(box.getByRole('button', { name: 'Move' }))
    await waitFor(() => expect(api.bodyOf('POST leads/11/status/')).toEqual({ status: 'won', reason: 'Signed', amount: '1,25,000' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  test('other stages ask for no amount, and cancelling sends nothing', async () => {
    const api = app()
    open('/leads')
    await menu(`Move ${NAME}`, 'Lost')
    const box = await dialog()
    expect(box.queryByLabelText(/Amount/)).not.toBeInTheDocument()
    await userEvent.click(box.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(screen.getByRole('button', { name: `Move ${NAME}` })).toHaveFocus())
    expect(writes(api.sent())).toEqual([])
    expect((await column('Estimation')).getByRole('link', { name: NAME })).toBeInTheDocument()
  })

  test('a field error stays in the dialog; a conflict shows its message and reloads', async () => {
    const api = app({ 'POST leads/11/status/': [
      [400, { code: 'invalid', message: 'Check the highlighted fields.', fields: { amount: ['Enter the amount quoted.'] } }],
      [409, { code: 'conflict', message: 'This lead is already a project.' }],
    ] })
    open('/leads')
    await menu(`Move ${NAME}`, 'Quotation sent')
    const box = await dialog()
    await userEvent.type(box.getByLabelText('Reason'), 'Sent')
    await userEvent.type(box.getByLabelText('Amount quoted'), 'abc')
    await userEvent.click(box.getByRole('button', { name: 'Move' }))
    expect(await box.findByText('Enter the amount quoted.')).toBeInTheDocument()
    const reads = () => api.sent().filter((s) => s === 'GET leads/').length
    const before = reads()
    await userEvent.click(box.getByRole('button', { name: 'Move' }))
    expect(await screen.findByText('This lead is already a project.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(reads()).toBeGreaterThan(before))
  })
})

describe('add a lead', () => {
  test('needs a name and project info', async () => {
    const api = app()
    open('/leads/new')
    await userEvent.click(await screen.findByRole('button', { name: 'Add lead' }))
    expect(await screen.findByText('Enter the client name.')).toBeInTheDocument()
    expect(screen.getByText('Enter the project info.')).toBeInTheDocument()
    expect(writes(api.sent())).toEqual([])
  })

  test('creates it, shows field errors, then opens it', async () => {
    const api = app({ 'POST leads/': [[400, { code: 'invalid', message: 'Check the highlighted fields.', fields: { email: ['Enter a valid email address.'] } }], [201, lead]] })
    const router = open('/leads/new')
    await userEvent.type(await screen.findByLabelText('Client name'), 'Meera')
    await userEvent.type(screen.getByLabelText('Project info'), 'Billing app')
    await userEvent.type(screen.getByLabelText('Email'), 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Add lead' }))
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add lead' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/leads/11'))
    expect(api.bodyOf('POST leads/')).toEqual({ full_name: 'Meera', details: 'Billing app', company_name: '', industry: '', email: 'x', phone: '' })
  })
})

describe('lead page', () => {
  test('shows details and activity as plain text, with no convert button before Won', async () => {
    app()
    open('/leads/11')
    await screen.findByRole('heading', { level: 1, name: NAME })
    expect(screen.getByText(/<script>window.__x=1<\/script>/)).toBeInTheDocument()
    expect(screen.getByText('<b>keen</b>')).toBeInTheDocument()
    expect(await screen.findByText('Moved from Requirement gathering to Estimation')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Convert to project' })).not.toBeInTheDocument()
    expect(document.querySelector('#content a[href^="mailto"]')).toBeNull()
  })

  test('a won lead is converted only after asking', async () => {
    const api = app({ 'POST leads/12/convert/': [[200, { ...won, product: { id: 4, name: 'Shah app' } }]] })
    open('/leads/12')
    await userEvent.click(await screen.findByRole('button', { name: 'Convert to project' }))
    expect(writes(api.sent())).toEqual([])
    await userEvent.click((await dialog()).getByRole('button', { name: 'Convert' }))
    expect(await screen.findByText('Project created.')).toBeInTheDocument()
    expect(writes(api.sent())).toEqual(['POST leads/12/convert/'])
  })

  test('a lead that is a project cannot be converted or moved', async () => {
    app()
    open('/leads/13')
    await screen.findByRole('heading', { level: 1, name: 'Already Project' })
    expect(screen.getByText('Shah app')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Convert to project' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Move/ })).not.toBeInTheDocument()
  })

  test('a form submission can only be promoted or deleted', async () => {
    const api = app({ 'POST leads/14/promote/': [[200, { ...submission, is_submission: false }]] })
    open('/leads/14')
    await screen.findByRole('heading', { level: 1, name: 'Form Person' })
    expect(screen.queryByRole('button', { name: /^Move/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add to activity' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete lead' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Make it a lead' }))
    expect(await screen.findByText('It is now on the board.')).toBeInTheDocument()
    expect(writes(api.sent())).toEqual(['POST leads/14/promote/'])
  })

  test('adds to the activity', async () => {
    const api = app({ 'POST leads/11/log/': [[200, detail()]] })
    open('/leads/11')
    await pick('Kind', 'Call')
    await userEvent.type(screen.getByLabelText('Details'), 'Spoke today')
    await userEvent.click(screen.getByRole('button', { name: 'Add to activity' }))
    await waitFor(() => expect(api.bodyOf('POST leads/11/log/')).toEqual({ kind: 'call', title: '', text: 'Spoke today' }))
    await waitFor(() => expect(screen.getByLabelText('Details')).toHaveValue(''))
  })

  test('asks before deleting, then leaves without asking for it again', async () => {
    const api = app({ 'DELETE leads/11/': [[204]] })
    const router = open('/leads/11')
    await userEvent.click(await screen.findByRole('button', { name: 'Delete lead' }))
    expect(writes(api.sent())).toEqual([])
    await userEvent.click((await dialog()).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/leads'))
    expect(api.sent().slice(api.sent().indexOf('DELETE leads/11/'))).not.toContain('GET leads/11/')
  })

  test('a missing lead says so', async () => {
    app({ 'GET leads/11/': [[404, { code: 'not_found', message: 'Not found.' }]] })
    open('/leads/11')
    expect(await screen.findByText('Lead not found')).toBeInTheDocument()
  })
})

describe('website submissions', () => {
  test('shows the secret address only here, and never stores it', async () => {
    app()
    const router = open('/leads')
    await column('Estimation')
    expect(document.body.innerHTML).not.toContain('SECRET-TOKEN')
    await router.navigate('/leads/website')
    expect(await screen.findByLabelText('Website form address')).toHaveValue(HOOK)
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('SECRET-TOKEN')
    expect(screen.getByRole('link', { name: 'Form Person' })).toHaveAttribute('href', '/leads/14')
  })

  test('rotating asks first and warns that the old form stops', async () => {
    const api = app({ 'GET leads/website/': [[200, website], [200, { ...website, webhook_url: 'https://api.example.com/api/v1/leads/NEW/' }]], 'POST leads/rotate/': [[200, { webhook_url: 'https://api.example.com/api/v1/leads/NEW/' }]] })
    open('/leads/website')
    await userEvent.click(await screen.findByRole('button', { name: 'Make a new address' }))
    const box = await dialog()
    expect(box.getByText(/website form stops working/)).toBeInTheDocument()
    expect(writes(api.sent())).toEqual([])
    await userEvent.click(box.getByRole('button', { name: 'Make a new address' }))
    await waitFor(() => expect(screen.getByLabelText('Website form address')).toHaveValue('https://api.example.com/api/v1/leads/NEW/'))
  })

  test('promotes a submission from the list', async () => {
    const api = app({ 'POST leads/14/promote/': [[200, { ...submission, is_submission: false }]] })
    open('/leads/website')
    await userEvent.click(await screen.findByRole('button', { name: 'Make Form Person a lead' }))
    await waitFor(() => expect(writes(api.sent())).toEqual(['POST leads/14/promote/']))
  })
})
