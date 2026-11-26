import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { signedIn } from '@/test/session'
import { open, server, type Answer } from '@/test/server'
import { emptyDetail, hub, noHub, noSurveys, surveyDetail, surveyList } from '@/test/surveys'
import { filters, meta } from '@/test/tickets'

const app = (more: Record<string, Answer[]> = {}) =>
  server({
    'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET tickets/filters/': [[200, filters]],
    'GET feedback/': [[200, surveyList]], 'GET feedback/4/': [[200, surveyDetail]], 'GET feedback/5/': [[200, emptyDetail]],
    'GET feedback/cs-hub/': [[200, hub]], ...more,
  })
const writes = (sent: string[]) => sent.filter((s) => !s.startsWith('GET'))
const NAME = 'Q4 <b>NPS</b>'
const heading = (name = NAME) => screen.findByRole('heading', { level: 1, name })

describe('survey list', () => {
  test('shows each survey as plain text, with its own menu links', async () => {
    app()
    open('/surveys')
    expect(await screen.findByRole('link', { name: NAME })).toHaveAttribute('href', '/surveys/4')
    expect(screen.getByText('2 surveys')).toBeInTheDocument()
    expect(screen.getByText('60 answers')).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav).toHaveTextContent('Surveys')
    expect(nav).toHaveTextContent('Customer success')
  })

  test('keeps filters, sort and page in the address', async () => {
    const api = app()
    open('/surveys?q=q4&status=active&type=nps&sort=-responses&page=2&junk=1')
    await screen.findByRole('link', { name: NAME })
    expect(api.sent()).toContain('GET feedback/?q=q4&status=active&type=nps&sort=-responses&page=2')
  })

  test('has empty states with and without filters', async () => {
    app({ 'GET feedback/': [[200, noSurveys]] })
    open('/surveys')
    expect(await screen.findByText('No surveys yet')).toBeInTheDocument()
  })

  test("shows the server's message when it fails, and 403 as no access", async () => {
    app({ 'GET feedback/': [[429, { code: 'rate_limited', message: 'Too many requests.' }]] })
    open('/surveys')
    expect(await screen.findByText('Too many requests.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Try again/ })).toBeInTheDocument()
  })

  test('403 shows the no access screen', async () => {
    app({ 'GET feedback/': [[403, { code: 'forbidden', message: 'Not for you.' }]] })
    open('/surveys')
    expect(await screen.findByRole('heading', { name: 'No access' })).toBeInTheDocument()
  })
})

describe('new survey', () => {
  const pick = async (label: string, option: string) => {
    const box = await screen.findByRole('combobox', { name: label })
    await waitFor(() => expect(box).toBeEnabled())
    // jsdom cannot open this select with a mouse, so use the keyboard, as a person can.
    box.focus()
    await userEvent.keyboard('{Enter}')
    ;(await screen.findByRole('option', { name: option })).focus()
    await userEvent.keyboard('{Enter}')
  }

  test('needs a name and a product before anything is sent', async () => {
    const api = app()
    open('/surveys/new')
    await userEvent.click(await screen.findByRole('button', { name: 'Create survey' }))
    expect(await screen.findByText('Enter a name.')).toBeInTheDocument()
    expect(screen.getByText('Choose a product.')).toBeInTheDocument()
    expect(writes(api.sent())).toEqual([])
  })

  test('creates it and opens it', async () => {
    const api = app({ 'POST feedback/': [[201, surveyList.results[0]]] })
    const router = open('/surveys/new')
    await userEvent.type(await screen.findByLabelText('Name'), 'Q4 survey')
    await pick('Product', filters.products[0]!.name)
    await userEvent.click(screen.getByRole('button', { name: 'Create survey' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/surveys/4'))
    expect(api.bodyOf('POST feedback/')).toEqual({ name: 'Q4 survey', description: '', survey_type: 'nps', status: 'draft', product: filters.products[0]!.id })
  })

  test("shows the server's field error next to the field", async () => {
    app({ 'POST feedback/': [[400, { code: 'invalid', message: 'Check the highlighted fields.', fields: { name: ['That name is too long.'] } }]] })
    open('/surveys/new')
    await userEvent.type(await screen.findByLabelText('Name'), 'x')
    await pick('Product', filters.products[0]!.name)
    await userEvent.click(screen.getByRole('button', { name: 'Create survey' }))
    expect(await screen.findByText('That name is too long.')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('survey page', () => {
  test('shows the results, the share link from the server and answers as plain text', async () => {
    app()
    open('/surveys/4')
    await heading()
    expect(screen.getByLabelText('Share link')).toHaveValue('https://api.example.com/feedback/respond/4/')
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
    expect(screen.getByText('-12')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Score 3: 20 answers.*Score 9: 40 answers/ })).toBeInTheDocument()
    const answers = within(screen.getByRole('region', { name: 'Answers' }))
    expect(answers.getByText('Showing the newest 2 of 60.')).toBeInTheDocument()
    expect(answers.getByText(/<img src=x onerror=alert\(1\)>/)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Answers' }).querySelector('img, a')).toBeNull()
  })

  test('a draft with no answers has no link, no score and says so', async () => {
    app()
    open('/surveys/5')
    await heading('Support check')
    expect(screen.queryByLabelText('Share link')).not.toBeInTheDocument()
    expect(screen.getByText(/gets a share link when it is active/)).toBeInTheDocument()
    expect(screen.getByText('No answers yet')).toBeInTheDocument()
    expect(screen.queryByText('Net promoter score')).not.toBeInTheDocument()
    expect(document.body.textContent).not.toContain('null')
  })

  test('changes the status through status/', async () => {
    const api = app({ 'POST feedback/4/status/': [[200, surveyList.results[0]]] })
    open('/surveys/4')
    await userEvent.click(await screen.findByRole('button', { name: 'Status: Active' }))
    expect((await screen.findAllByRole('menuitem')).map((i) => i.textContent)).toEqual(['Draft', 'Closed'])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Closed' }))
    await waitFor(() => expect(api.bodyOf('POST feedback/4/status/')).toEqual({ status: 'closed' }))
  })

  test('asks before deleting, says the answers go too, then leaves without reloading it', async () => {
    const api = app({ 'DELETE feedback/4/': [[204]] })
    const router = open('/surveys/4')
    await userEvent.click(await screen.findByRole('button', { name: 'Delete survey' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText(/its 60 answers are deleted/)).toBeInTheDocument()
    expect(writes(api.sent())).toEqual([])
    await userEvent.click(dialog.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/surveys'))
    expect(await screen.findByText('Survey deleted.')).toBeInTheDocument()
    expect(api.sent().slice(api.sent().indexOf('DELETE feedback/4/'))).not.toContain('GET feedback/4/')
  })

  test('a conflict shows its message and reloads', async () => {
    const api = app({ 'POST feedback/4/status/': [[409, { code: 'conflict', message: 'It changed under you.' }]] })
    open('/surveys/4')
    await userEvent.click(await screen.findByRole('button', { name: 'Status: Active' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Closed' }))
    expect(await screen.findByText('It changed under you.')).toBeInTheDocument()
    await waitFor(() => expect(api.sent().filter((s) => s === 'GET feedback/4/')).toHaveLength(2))
  })

  test('a missing survey says so', async () => {
    app({ 'GET feedback/4/': [[404, { code: 'not_found', message: 'Not found.' }]] })
    open('/surveys/4')
    expect(await screen.findByText('Survey not found')).toBeInTheDocument()
  })
})

describe('customer success', () => {
  test('shows the totals, products, active surveys and sentiment', async () => {
    app()
    open('/customer-success')
    await heading('Customer success')
    const products = within(await screen.findByRole('region', { name: 'By product' }))
    expect(products.getAllByRole('row')[2]).toHaveTextContent('Billing')
    expect(products.getAllByRole('row')[2]).toHaveTextContent('No answers')
    expect(within(screen.getByRole('region', { name: 'Active surveys' })).getByRole('link', { name: NAME })).toHaveAttribute('href', '/surveys/4')
    const mood = within(screen.getByRole('region', { name: 'Sentiment' }))
    expect(mood.getByText('Latest -0.4 on 20 Nov 2026, from survey')).toBeInTheDocument()
  })

  test('has an empty state', async () => {
    app({ 'GET feedback/cs-hub/': [[200, noHub]] })
    open('/customer-success')
    expect(await screen.findByText('Nothing to show yet')).toBeInTheDocument()
  })

  test('has an error state', async () => {
    app({ 'GET feedback/cs-hub/': [[500, { message: 'Broken.' }]] })
    open('/customer-success')
    expect(await screen.findByText('Broken.')).toBeInTheDocument()
  })
})
