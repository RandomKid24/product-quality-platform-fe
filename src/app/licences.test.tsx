import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { admin } from '@/test/platform'
import { open, server, type Answer } from '@/test/server'
import { signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const KEY = 'eyJhIjoxfQ.c2ln'
const licence = {
  id: 1, customer: 'Kitchen <b>to</b> Shop', machine: 'DDE8-386D-D9C6-290C', issued_on: '2026-12-30', expires_on: '2027-12-30', days: 365,
  note: '', key: KEY, issued_by: { id: 1, name: 'Ann Owner' }, created_at: '2026-12-30T04:30:00Z',
}
const app = (more: Record<string, Answer[]> = {}, session: object = admin) =>
  server({ 'GET session/': [[200, session]], 'GET meta/': [[200, meta]], 'GET licences/': [[200, { configured: true, licences: [licence] }]], ...more })
const fill = async (label: string, text: string) => userEvent.type(await screen.findByLabelText(label), text)

describe('licences', () => {
  test('asks for nothing without platform_admin', async () => {
    const api = app({}, signedIn)
    open('/licences')
    expect(await screen.findByText('Only owners and admins of the main company can open this.')).toBeInTheDocument()
    expect(api.sent().filter((s) => s.includes('licences'))).toEqual([])
  })

  test('lists issued licences as plain text, with a copy button for each key', async () => {
    app()
    open('/licences')
    const list = await screen.findByRole('region', { name: 'Issued licences' })
    expect(within(list).getByText('Kitchen <b>to</b> Shop')).toBeInTheDocument()
    expect(within(list).getByText('DDE8-386D-D9C6-290C')).toBeInTheDocument()
    expect(within(list).getByRole('button', { name: 'Copy key for Kitchen <b>to</b> Shop' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveTextContent('Licences')
  })

  test('has an empty state, and says when the server has no signing key', async () => {
    app({ 'GET licences/': [[200, { configured: false, licences: [] }]] })
    open('/licences')
    expect(await screen.findByText('No licences yet')).toBeInTheDocument()
    expect(screen.getByText(/cannot sign licences yet/)).toBeInTheDocument()
  })

  test('a bad machine ID is stopped before anything is sent', async () => {
    const api = app()
    open('/licences')
    await fill('Shop or customer', 'Shop')
    await fill('Machine ID', '1234')
    await userEvent.click(screen.getByRole('button', { name: 'Make licence' }))
    expect(await screen.findByText(/A machine ID looks like/)).toBeInTheDocument()
    expect(api.sent().filter((s) => s.startsWith('POST'))).toEqual([])
  })

  test('makes a licence and shows its key to copy', async () => {
    const api = app({ 'POST licences/': [[201, { ...licence, id: 2, customer: 'New Shop', key: 'NEW.KEY' }]] })
    open('/licences')
    await fill('Shop or customer', 'New Shop')
    await fill('Machine ID', 'dde8-386d-d9c6-290c')
    await userEvent.click(screen.getByRole('button', { name: 'Make licence' }))
    expect(await screen.findByText(/Licence for/)).toHaveTextContent('New Shop')
    expect(screen.getByDisplayValue('NEW.KEY')).toBeInTheDocument()
    expect(api.sent().filter((s) => s.startsWith('POST'))).toEqual(['POST licences/'])
  })

  test('a server without its key says so', async () => {
    app({ 'POST licences/': [[503, { code: 'licence_key_missing', message: 'This server cannot sign licences yet: the signing key is not set up.' }]] })
    open('/licences')
    await fill('Shop or customer', 'Shop')
    await fill('Machine ID', 'DDE8-386D-D9C6-290C')
    await userEvent.click(screen.getByRole('button', { name: 'Make licence' }))
    expect(await screen.findByText(/signing key is not set up/)).toBeInTheDocument()
  })

  test('checks a pasted key', async () => {
    app({ 'POST licences/check/': [[200, { valid: false, message: 'This licence key is not genuine.', customer: '', machine: '', issued_on: null, expires_on: null, days_left: 0 }]] })
    open('/licences')
    await fill('Licence key', KEY)
    await userEvent.click(screen.getByRole('button', { name: 'Check key' }))
    expect(await screen.findByText('This licence key is not genuine.')).toBeInTheDocument()
  })
})
