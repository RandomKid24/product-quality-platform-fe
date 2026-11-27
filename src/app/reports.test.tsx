import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { pick } from '@/test/pick'
import { filtered, report, reportList } from '@/test/reports'
import { open, server, type Answer } from '@/test/server'
import { permissionsFor, signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const as = (role: string) => ({ ...signedIn, company: { ...signedIn.company, role }, permissions: permissionsFor(role) })
const app = (more: Record<string, Answer[]> = {}, role = 'owner') =>
  server({ 'GET session/': [[200, as(role)]], 'GET meta/': [[200, meta]], 'GET reports/': [[200, reportList]], 'GET reports/hours/': [[200, report]], 'GET reports/tickets-open/': [[200, filtered]], ...more })

describe('report library', () => {
  test('groups the reports under the server’s headings', async () => {
    app()
    open('/reports')
    const group = await screen.findByRole('region', { name: 'Projects and time' })
    expect(within(group).getByRole('link', { name: 'Hours logged' })).toHaveAttribute('href', '/reports/hours')
    expect(within(group).queryByRole('link', { name: 'Open tickets' })).not.toBeInTheDocument()
  })

  test('is hidden from other roles, and 403 shows no access', async () => {
    app({ 'GET reports/': [[403, { code: 'forbidden', message: 'Only owners and admins can do this.' }]] }, 'developer')
    open('/reports')
    expect(await screen.findByRole('heading', { name: 'No access' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Reports' })).not.toBeInTheDocument()
  })

  test('has an error state', async () => {
    app({ 'GET reports/': [[429, { message: 'Too many requests.' }]] })
    open('/reports')
    expect(await screen.findByText('Too many requests.')).toBeInTheDocument()
  })
})

describe('one report', () => {
  test('shows rows exactly as sent, with numbers on the right', async () => {
    app()
    open('/reports/hours')
    const name = await screen.findByRole('cell', { name: '<b>Ann</b>' })
    expect(name).not.toHaveClass('text-right')
    expect(screen.getByRole('cell', { name: '1,204.5' })).toHaveClass('text-right')
    expect(screen.getByRole('columnheader', { name: 'Hours' })).toHaveClass('text-right')
    expect(screen.getByText('Hours come from the daily report.')).toBeInTheDocument()
    expect(screen.queryByText(/first/i)).not.toBeInTheDocument()
  })

  test('shows only the filters the report lists', async () => {
    app()
    open('/reports/hours')
    expect(await screen.findByRole('combobox', { name: 'Period' })).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Product' })).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Person' })).not.toBeInTheDocument()
  })

  test('says when only the first rows are shown, and keeps filters in the address and downloads', async () => {
    const api = app()
    const router = open('/reports/tickets-open?product=3')
    expect(await screen.findByText('Showing the first 500 of 900 rows. The download has all of them.')).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Period' })).not.toBeInTheDocument()
    expect(api.sent()).toContain('GET reports/tickets-open/?product=3')
    await pick('Person', 'Dev One')
    await waitFor(() => expect(router.state.location.search).toBe('?product=3&person=7'))
    expect(screen.getByRole('link', { name: 'Download CSV' })).toHaveAttribute('href', '/api/web/v1/reports/tickets-open/?product=3&person=7&export=csv')
    expect(screen.getByRole('link', { name: 'Download Excel' })).toHaveAttribute('href', '/api/web/v1/reports/tickets-open/?product=3&person=7&export=xlsx')
    expect(api.sent().some((s) => s.includes('export='))).toBe(false) // downloads are links, never fetched
  })

  test('chosen dates start from the period on screen and replace it', async () => {
    const api = app({ 'GET reports/hours/': [[200, report]] })
    const router = open('/reports/hours?period=7d')
    await pick('Period', 'Chosen dates')
    await waitFor(() => expect(router.state.location.search).toBe('?start=2026-10-27&end=2026-11-26'))
    expect(await screen.findByLabelText('From')).toHaveValue('2026-10-27')
    await pick('Period', 'Last 7 days')
    await waitFor(() => expect(router.state.location.search).toBe('?period=7d'))
    expect(api.sent()).toContain('GET reports/hours/?start=2026-10-27&end=2026-11-26')
    expect(screen.queryByLabelText('From')).not.toBeInTheDocument()
  })

  test('a date is only sent once it is whole, and the box keeps what is being typed', async () => {
    const api = app()
    const router = open('/reports/hours?start=2026-01-01&end=2026-11-27')
    const from = await screen.findByLabelText('From')
    fireEvent.change(from, { target: { value: '' } }) // a half-typed date reads as empty
    expect(from).toHaveValue('')
    fireEvent.change(from, { target: { value: '0002-11-20' } }) // the first digit of the year
    expect(from).toHaveValue('0002-11-20')
    expect(router.state.location.search).toBe('?start=2026-01-01&end=2026-11-27')
    fireEvent.change(from, { target: { value: '2026-11-20' } })
    await waitFor(() => expect(router.state.location.search).toBe('?start=2026-11-20&end=2026-11-27'))
    expect(api.sent().some((s) => s.includes('0002'))).toBe(false)
    await router.navigate('/reports/hours?start=2026-02-01&end=2026-11-27') // back button, or a link
    await waitFor(() => expect(screen.getByLabelText('From')).toHaveValue('2026-02-01'))
  })

  test('has an empty state and a not found state', async () => {
    app({ 'GET reports/hours/': [[200, { ...report, rows: [], total: 0 }]], 'GET reports/nope/': [[404, { message: 'Not found.' }]] })
    const router = open('/reports/hours')
    expect(await screen.findByText('No rows')).toBeInTheDocument()
    await router.navigate('/reports/nope')
    expect(await screen.findByText('Report not found')).toBeInTheDocument()
  })
})
