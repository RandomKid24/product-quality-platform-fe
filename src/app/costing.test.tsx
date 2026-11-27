import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { estimate, estimateList, quote, result } from '@/test/costing'
import { open, server, type Answer } from '@/test/server'
import { permissionsFor, signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const as = (role: string) => ({ ...signedIn, company: { ...signedIn.company, role }, permissions: permissionsFor(role) })
const app = (more: Record<string, Answer[]> = {}, role = 'owner') =>
  server({
    'GET session/': [[200, as(role)]], 'GET meta/': [[200, meta]], 'GET costing/': [[200, estimateList]],
    'GET costing/3/': [[200, estimate]], 'GET costing/3/quote/': [[200, quote]], 'POST costing/calc/': [[200, result()]], ...more,
  })
const writes = (sent: string[]) => sent.filter((s) => !s.startsWith('GET') && s !== 'POST costing/calc/')
const calcs = (sent: string[]) => sent.filter((s) => s === 'POST costing/calc/')
const stored = () => JSON.stringify({ ...localStorage, ...sessionStorage })
const figure = (label: string) => within(screen.getByRole('region', { name: 'Figures' })).getByText(label).closest('div')!

describe('estimate list', () => {
  test('lists estimates as plain text with money as the server sent it', async () => {
    app()
    open('/costing')
    expect(await screen.findByRole('link', { name: 'Shop <b>app</b>' })).toHaveAttribute('href', '/costing/3')
    expect(screen.getByText('₹1,80,000.00')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveTextContent('Cost estimates')
  })

  test('is hidden from other roles, and 403 shows no access', async () => {
    app({ 'GET costing/': [[403, { code: 'forbidden', message: 'Owners and admins only.' }]] }, 'developer')
    open('/costing')
    expect(await screen.findByRole('heading', { name: 'No access' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Cost estimates' })).not.toBeInTheDocument()
  })

  test('has empty and error states', async () => {
    app({ 'GET costing/': [[200, { results: [] }]] })
    open('/costing')
    expect(await screen.findByText('No estimates yet')).toBeInTheDocument()
  })

  test('shows the server message when it fails', async () => {
    app({ 'GET costing/': [[429, { code: 'rate_limited', message: 'Too many requests.' }]] })
    open('/costing')
    expect(await screen.findByText('Too many requests.')).toBeInTheDocument()
  })
})

describe('estimate form', () => {
  test('previews through calc after typing stops, once, with what was typed', async () => {
    const api = app({ 'POST costing/calc/': [[200, result('0.00', '0.00')], [200, result('555.00', '777.00')]] })
    open('/costing/new')
    await waitFor(() => expect(calcs(api.sent())).toHaveLength(1), { timeout: 2000 })
    await userEvent.type(screen.getByLabelText('Office rent a month'), '20000')
    expect(calcs(api.sent())).toHaveLength(1)
    await waitFor(() => expect(calcs(api.sent())).toHaveLength(2), { timeout: 2000 })
    await waitFor(() => expect(figure('Our cost')).toHaveTextContent('₹555.00'))
    const fetch = vi.mocked(window.fetch)
    const last = fetch.mock.calls.filter(([url]) => String(url).endsWith('/costing/calc/')).at(-1)!
    expect(JSON.parse(last[1]!.body as string)).toMatchObject({ rent_monthly: '20000', dedicated_days: '45', people: [], others: [] })
  })

  test('a slower older reply never replaces a newer one', async () => {
    const api = app()
    const real = window.fetch
    let releaseOld = () => {}
    let count = 0
    const answer = (body: unknown) => new Response(JSON.stringify(body), { status: 200 })
    vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
      if (!String(url).endsWith('/costing/calc/')) return real(url, init)
      count++
      if (count === 1) return new Promise<Response>((resolve) => { releaseOld = () => resolve(answer(result('111.00'))) })
      return Promise.resolve(answer(result('222.00')))
    }))
    open('/costing/new')
    await waitFor(() => expect(count).toBe(1), { timeout: 2000 })
    await userEvent.type(screen.getByLabelText('Office rent a month'), '5')
    await waitFor(() => expect(figure('Our cost')).toHaveTextContent('₹222.00'), { timeout: 2000 })
    releaseOld()
    await new Promise((r) => setTimeout(r, 50))
    expect(figure('Our cost')).toHaveTextContent('₹222.00')
    expect(api.sent()).toBeDefined()
  })

  test('needs a name and whole day counts, then creates with every row', async () => {
    const api = app({ 'POST costing/': [[201, estimate]] })
    const router = open('/costing/new')
    const days = await screen.findByLabelText('Dedicated days')
    await userEvent.clear(days)
    await userEvent.type(days, '1.5')
    await userEvent.click(screen.getByRole('button', { name: 'Save estimate' }))
    expect(await screen.findByText('Give the estimate a project name.')).toBeInTheDocument()
    expect(screen.getByText('Use a whole number from 0 to 36500.')).toBeInTheDocument()
    expect(writes(api.sent())).toEqual([])
    await userEvent.clear(days)
    await userEvent.type(days, '30')
    await userEvent.type(screen.getByLabelText('Project name'), 'New one')
    await userEvent.click(screen.getByRole('button', { name: 'Add person' }))
    await userEvent.type(screen.getByLabelText('Monthly salary, person 1'), '50000')
    await userEvent.click(screen.getByRole('button', { name: 'Save estimate' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/costing/3'))
    expect(api.bodyOf('POST costing/')).toMatchObject({ name: 'New one', dedicated_days: '30', people: [{ name: '', role: '', salary: '50000', time: '', unit: 'days', ai: true }], others: [] })
  })

  test('saving sends only what changed, and a whole row list if any row changed', async () => {
    const api = app({ 'PATCH costing/3/': [[400, { code: 'invalid', message: 'Check the highlighted fields.', fields: { name: ['Too long.'] } }], [200, estimate]] })
    open('/costing/3')
    const salary = await screen.findByLabelText('Monthly salary, person 1')
    await userEvent.clear(salary)
    await userEvent.type(salary, '99000')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Too long.')).toBeInTheDocument()
    expect(api.bodyOf('PATCH costing/3/')).toEqual({ people: [{ name: 'Asha SECRET', role: 'Developer', salary: '99000', time: '20', unit: 'days', ai: true }] })
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Estimate saved.')).toBeInTheDocument()
    expect(stored()).not.toMatch(/SECRET|98765|99000/)
  })

  test('forgets salaries after leaving the estimate', async () => {
    app()
    const log = vi.spyOn(console, 'log')
    const router = open('/costing/3')
    await screen.findByDisplayValue('98765')
    expect(stored()).not.toMatch(/SECRET|98765/)
    await router.navigate('/costing')
    await screen.findByRole('link', { name: 'Shop <b>app</b>' })
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/SECRET|98765/)
    log.mockRestore()
  })

  test('asks before deleting, and duplicate opens the copy', async () => {
    const api = app({ 'DELETE costing/3/': [[204]], 'POST costing/3/duplicate/': [[201, { ...estimate, id: 4 }]], 'GET costing/4/': [[200, { ...estimate, id: 4, inputs: { ...estimate.inputs, name: 'Shop app (copy)' } }]] })
    const router = open('/costing/3')
    await userEvent.click(await screen.findByRole('button', { name: 'Duplicate' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/costing/4'))
    await waitFor(() => expect(screen.getByLabelText('Project name')).toHaveValue('Shop app (copy)'))
    await router.navigate('/costing/3')
    await waitFor(() => expect(screen.getByLabelText('Project name')).toHaveValue('Shop app'))
    await userEvent.click(screen.getByRole('button', { name: 'Delete estimate' }))
    expect(writes(api.sent())).toEqual(['POST costing/3/duplicate/'])
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/costing'))
  })

  test('a missing estimate says so', async () => {
    app({ 'GET costing/3/': [[404, { code: 'not_found', message: 'Not found.' }]] })
    open('/costing/3')
    expect(await screen.findByText('Estimate not found')).toBeInTheDocument()
  })
})

describe('client quote', () => {
  test('uses only the quote endpoint and shows nothing private', async () => {
    const api = app()
    open('/costing/3/quote')
    expect(await screen.findByRole('heading', { level: 1, name: 'Shop app' })).toBeInTheDocument()
    expect(screen.getByText('<i>Hosting</i>')).toBeInTheDocument()
    expect(screen.getByText('₹1,80,000.00')).toBeInTheDocument()
    expect(api.sent().filter((s) => s.includes('costing'))).toEqual(['GET costing/3/quote/'])
    expect(document.body.textContent).not.toMatch(/SECRET|98,765|salary|cost|margin|profit/i)
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    await userEvent.click(screen.getByRole('button', { name: 'Print or save as PDF' }))
    expect(print).toHaveBeenCalled()
    print.mockRestore()
  })

  test('has an error state', async () => {
    app({ 'GET costing/3/quote/': [[500, { message: 'Broken.' }]] })
    open('/costing/3/quote')
    expect(await screen.findByText('Broken.')).toBeInTheDocument()
  })
})
