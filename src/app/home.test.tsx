import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { mine, record } from '@/test/attendance'
import { home } from '@/test/home'
import { open, server, type Answer } from '@/test/server'
import { signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const app = (more: Record<string, Answer[]> = {}) =>
  server({ 'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET home/': [[200, home]], 'GET todos/': [[200, { todos: [] }]], ...more })
const part = (name: string) => screen.findByRole('region', { name })

describe('home', () => {
  test('shows today, the reminder and my work, with no punch or approve buttons', async () => {
    app()
    open('/home')
    const today = await part('Today')
    for (const text of ['2h 15m', '10:05 am', '2h 30m']) expect(today).toHaveTextContent(text)
    expect(within(today).getByRole('link', { name: 'DSR 2h 30m of 8h' })).toHaveAttribute('href', '/dsr')
    const numbers = await part('Your numbers')
    expect(numbers).toHaveTextContent('Something is overdue')
    expect(within(numbers).getByRole('link', { name: /My open tickets/ })).toHaveAttribute('href', '/tickets?assigned=me')
    expect(await part('This week')).toHaveTextContent('4-day on-time streak')
    expect(screen.getByText('You have nothing on your DSR for today.')).toBeInTheDocument()
    expect(screen.getByText('10 tickets resolved this week')).toBeInTheDocument()
    const mine = await part('My tickets')
    expect(within(mine).getAllByRole('link', { name: '<i>Broken</i> login' })[0]).toHaveAttribute('href', '/tickets/5')
    expect(within(mine).getByRole('link', { name: 'All 9 of my tickets' })).toHaveAttribute('href', '/tickets?assigned=me')
    expect(screen.queryByRole('button', { name: /punch|approve|reject/i })).not.toBeInTheDocument()
  })

  test('punches in from the first card, in one press', async () => {
    const api = app({
      'GET attendance/me/': [[200, mine]],
      'POST attendance/punch/': [[200, { action: 'checked_in', message: 'Checked in at 10:02 am.', today: record }]],
    })
    open('/home')
    await userEvent.click(await screen.findByRole('button', { name: 'Punch in' }))
    await waitFor(() => expect(api.sent()).toContain('POST attendance/punch/'))
    expect(await screen.findByText('Checked in at 10:02 am.')).toBeInTheDocument()
  })

  test('shows leave and the error pulse as plain text', async () => {
    app()
    open('/home')
    const leave = await part('Leave')
    expect(leave).toHaveTextContent('10 of 12 left')
    expect(leave).toHaveTextContent('1 used')
    expect(leave).toHaveTextContent('1 request waiting for approval')
    const pulse = await part('Error pulse')
    expect(await part('Your numbers')).toHaveTextContent('3 fewer than last week')
    expect(within(pulse).getByRole('link', { name: '<img src=x onerror=alert(1)>' })).toHaveAttribute('href', '/errors/9')
    expect(document.querySelector('img')).toBeNull()
  })

  test('owners and admins see approvals, the team and activity', async () => {
    app()
    open('/home')
    const approvals = await part('Approvals')
    expect(approvals).toHaveTextContent('8 waiting. Showing 2.')
    expect(approvals).toHaveTextContent('Your own request')
    expect(approvals).toHaveTextContent('<b>forgot</b>')
    expect(within(approvals).getByRole('link', { name: 'Dev One' })).toHaveAttribute('href', '/leave/approvals')
    expect(within(approvals).getByRole('link', { name: 'Ann Lee' })).toHaveAttribute('href', '/attendance/corrections')
    const team = await part('Team today')
    expect(team).toHaveTextContent('1h 15m late')
    expect(team).toHaveTextContent('Casual leave, to 29 Nov 2026, waiting for approval')
    const activity = await part('Recent activity')
    expect(within(activity).getByRole('link', { name: 'AUM-014 created' })).toHaveAttribute('href', '/tickets/5')
    expect(within(activity).queryByRole('link', { name: 'newbie joined' })).not.toBeInTheDocument()
  })

  test('hides the company cards when the server sends none, and the reminder when not needed', async () => {
    app({ 'GET home/': [[200, { ...home, admin: null, dsr_nudge: false }]] })
    open('/home')
    await part('Your numbers')
    for (const name of ['Approvals', 'Team today', 'Recent activity', 'Company']) expect(screen.queryByRole('region', { name })).not.toBeInTheDocument()
    expect(screen.queryByText('You have nothing on your DSR for today.')).not.toBeInTheDocument()
  })

  test('a failed home still shows the to-dos', async () => {
    app({ 'GET home/': [[429, { message: 'Too many requests.' }]] })
    open('/home')
    expect(await screen.findByText('Too many requests.')).toBeInTheDocument()
    expect(await part('To-dos')).toBeInTheDocument()
  })
})
