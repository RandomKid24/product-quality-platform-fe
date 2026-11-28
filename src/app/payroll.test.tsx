import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { detail, preview, rate, salaries, slip } from '@/test/payroll'
import { open, server, type Answer } from '@/test/server'
import { signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const app = (more: Record<string, Answer[]> = {}) =>
  server({ 'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET notifications/': [[404, {}]], ...more })

describe('payslips', () => {
  test("shows the server's figures and explanation", async () => {
    app({ 'GET payroll/me/9/': [[200, slip]] })
    open('/payroll/me/9')
    const money = await screen.findByRole('region', { name: 'Money' })
    expect(money).toHaveTextContent('₹48,483.33')
    expect(money).toHaveTextContent('₹50,000.00')
    expect(screen.getByRole('region', { name: 'Late arrivals' })).toHaveTextContent('Half day')
    expect(screen.getByRole('region', { name: 'Expenses repaid' })).toHaveTextContent('INR 250')
    expect(screen.queryByRole('button', { name: 'Delete payslip' })).not.toBeInTheDocument()
  })

  test("someone else's payslip reads as not found", async () => {
    app({ 'GET payroll/me/9/': [[404, { code: 'not_found', message: 'Not found.' }]] })
    open('/payroll/me/9')
    expect(await screen.findByText('Payslip not found')).toBeInTheDocument()
  })

  test('a locked payslip cannot be deleted', async () => {
    app({ 'GET payroll/payslips/9/': [[200, { ...slip, run: { ...slip.run, is_locked: true } }]] })
    open('/payroll/payslips/9')
    expect(await screen.findByText('Unlock the pay run to delete this payslip.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete payslip' })).not.toBeInTheDocument()
  })
})

describe('pay runs', () => {
  test('flags out of date payslips and sets the lock', async () => {
    const s = app({ 'GET payroll/runs/4/': [[200, detail]], 'POST payroll/runs/4/lock/': [[200, { ...detail.run, is_locked: true }]] })
    const user = userEvent.setup()
    open('/payroll/runs/4')
    expect(await screen.findByText('Now ₹49,000.00')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Download CSV' })).toHaveAttribute('href', '/api/web/v1/payroll/runs/4/?export=csv')
    await user.click(screen.getByRole('button', { name: 'Lock' }))
    await waitFor(() => expect(s.sent()).toContain('POST payroll/runs/4/lock/'))
    expect(s.bodyOf('POST payroll/runs/4/lock/')).toEqual({ locked: true })
  })

  test('warns that creating again replaces, and sends only after a yes', async () => {
    const s = app({ 'GET payroll/preview/': [[200, preview]], 'POST payroll/runs/': [[200, detail]], 'GET payroll/runs/4/': [[200, detail]] })
    const user = userEvent.setup()
    const router = open('/payroll/preview')
    await user.click(await screen.findByRole('button', { name: 'Replace payslips' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('deleted and made again')
    expect(s.sent()).not.toContain('POST payroll/runs/')
    await user.click(within(dialog).getByRole('button', { name: 'Replace' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/payroll/runs/4'))
    expect(s.bodyOf('POST payroll/runs/')).toEqual({ month: '2026-11' })
  })

  test('a locked cycle has no create button', async () => {
    app({ 'GET payroll/preview/': [[200, { ...preview, run_locked: true }]] })
    open('/payroll/preview')
    expect(await screen.findByText(/are locked/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /(create|replace).*payslips/i })).not.toBeInTheDocument()
  })
})

describe('salaries', () => {
  const setup = async (more: Record<string, Answer[]> = {}) => {
    const s = app({ 'GET payroll/profiles/': [[200, salaries]], 'POST payroll/profiles/': [[200, rate]], ...more })
    const user = userEvent.setup()
    open('/payroll/profiles')
    await user.click(await screen.findByRole('button', { name: "Change Dev Rao's salary" }))
    return { s, user, dialog: screen.getByRole('dialog') }
  }

  test('a raise sends a new start date and the new amount', async () => {
    const { s, user, dialog } = await setup()
    expect(within(dialog).getByLabelText('Amount')).toHaveValue('')
    await user.type(within(dialog).getByLabelText('Amount'), '60000')
    await user.clear(within(dialog).getByLabelText('Starts on'))
    await user.type(within(dialog).getByLabelText('Starts on'), '2027-01-01')
    await user.click(within(dialog).getByRole('button', { name: 'Add raise' }))
    await waitFor(() => expect(s.sent()).toContain('POST payroll/profiles/'))
    expect(s.bodyOf('POST payroll/profiles/')).toEqual({ user_id: 42, effective_from: '2027-01-01', monthly_salary: '60000' })
  })

  test('a raise cannot silently overwrite a rate that starts that day', async () => {
    const { s, user, dialog } = await setup()
    await user.type(within(dialog).getByLabelText('Amount'), '60000')
    await user.clear(within(dialog).getByLabelText('Starts on'))
    await user.type(within(dialog).getByLabelText('Starts on'), '2026-04-01')
    await user.click(within(dialog).getByRole('button', { name: 'Add raise' }))
    expect(await within(dialog).findByText(/A rate already starts that day/)).toBeInTheDocument()
    expect(s.sent()).not.toContain('POST payroll/profiles/')
  })

  test('a correction keeps the start date and sends only what changed', async () => {
    const { s, user, dialog } = await setup()
    await user.click(within(dialog).getByRole('radio', { name: 'Correct a rate' }))
    expect(within(dialog).queryByLabelText('Starts on')).not.toBeInTheDocument()
    expect(within(dialog).getByLabelText('Amount')).toHaveValue('50000.00')
    await user.clear(within(dialog).getByLabelText('Amount'))
    await user.type(within(dialog).getByLabelText('Amount'), '51000')
    await user.click(within(dialog).getByRole('button', { name: 'Save correction' }))
    await waitFor(() => expect(s.sent()).toContain('POST payroll/profiles/'))
    expect(s.bodyOf('POST payroll/profiles/')).toEqual({ user_id: 42, effective_from: '2026-04-01', monthly_salary: '51000' })
  })

  test("the server's salary message shows under the amount", async () => {
    const { user, dialog } = await setup({ 'POST payroll/profiles/': [[400, { code: 'invalid', message: 'That salary looks wrong.', fields: { monthly_salary: ['That salary looks wrong.'] } }]] })
    await user.type(within(dialog).getByLabelText('Amount'), '999999999999')
    await user.click(within(dialog).getByRole('button', { name: 'Add raise' }))
    expect(await within(dialog).findAllByText('That salary looks wrong.')).toHaveLength(1)
  })
})

test('a holiday refusal shows under its box', async () => {
  app({ 'GET payroll/holidays/': [[200, { results: [], weekly_off_days: [5, 6] }]], 'POST payroll/holidays/': [[400, { code: 'invalid', message: 'There is already a holiday on that day.', fields: { date: ['There is already a holiday on that day.'] } }]] })
  const user = userEvent.setup()
  open('/payroll/holidays')
  await user.click(await screen.findByRole('button', { name: 'Add holiday' }))
  expect(await screen.findAllByText('There is already a holiday on that day.')).toHaveLength(1)
})
