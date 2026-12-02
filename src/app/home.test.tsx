import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, test } from 'vitest'
import { mine, record } from '@/test/attendance'
import { home } from '@/test/home'
import { open, server, type Answer } from '@/test/server'
import { signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const app = (more: Record<string, Answer[]> = {}) =>
  server({ 'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET home/': [[200, home]], 'GET todos/': [[200, { todos: [] }]], ...more })
const part = (name: string) => screen.findByRole('region', { name })

describe('home', () => {
  beforeEach(() => localStorage.clear())

  test('shows today, the reminder and my work, with no punch or approve buttons', async () => {
    app()
    open('/home')
    const today = await part('Today')
    for (const text of ['2h 15m', '10:05 am', '2h 30m']) expect(today).toHaveTextContent(text)
    expect(within(today).getByRole('link', { name: 'DSR 2h 30m of 8h' })).toHaveAttribute('href', '/dsr')
    const figure = await screen.findByRole('link', { name: /My open tickets/ })
    expect(figure).toHaveTextContent('Something is overdue')
    expect(figure).toHaveAttribute('href', '/tickets?assigned=me')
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
    expect(within(leave).getByRole('progressbar', { name: /10 of 12 left/ })).toBeInTheDocument()
    expect(within(leave).getByLabelText('Unpaid: 1 used')).toBeInTheDocument()
    expect(leave).toHaveTextContent('1 waiting for approval')
    const pulse = await part('Error pulse')
    expect(await screen.findByRole('link', { name: /Errors this week/ })).toHaveTextContent('3 fewer than last week')
    expect(within(pulse).getByRole('link', { name: /<img src=x onerror=alert\(1\)>/ })).toHaveAttribute('href', '/errors/9')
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
    const activity = await part('Recent activity')
    expect(within(activity).getByRole('link', { name: 'AUM-014 created' })).toHaveAttribute('href', '/tickets/5')
    expect(within(activity).queryByRole('link', { name: 'newbie joined' })).not.toBeInTheDocument()
  })

  test('hides the company cards when the server sends none, and the reminder when not needed', async () => {
    app({ 'GET home/': [[200, { ...home, admin: null, dsr_nudge: false }]] })
    open('/home')
    await screen.findByRole('link', { name: /My open tickets/ })
    for (const name of ['Approvals', 'Team today', 'Recent activity', 'Company']) expect(screen.queryByRole('region', { name })).not.toBeInTheDocument()
    expect(screen.queryByText('You have nothing on your DSR for today.')).not.toBeInTheDocument()
  })

  test('a failed home still shows the to-dos', async () => {
    app({ 'GET home/': [[429, { message: 'Too many requests.' }]] })
    open('/home')
    expect(await screen.findByText('Too many requests.')).toBeInTheDocument()
    expect(await part('To-dos')).toBeInTheDocument()
  })

  describe('arranging the widgets', () => {
    const ids = () => screen.getAllByRole('listitem', { name: '' }).length
    const titles = () => within(screen.getByRole('list', { name: 'Home widgets' })).getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

    test('removes a widget, keeps that for this person in this browser, and adds it back', async () => {
      app()
      open('/home')
      await part('Leave')
      await userEvent.click(screen.getByRole('button', { name: 'Customize' }))
      await userEvent.click(screen.getByRole('button', { name: 'Remove Leave' }))
      expect(screen.queryByRole('button', { name: 'Remove Leave' })).not.toBeInTheDocument()
      expect(JSON.parse(localStorage.getItem('home-layout:1')!).hidden).toEqual(['leave'])
      await userEvent.click(screen.getByRole('button', { name: 'Done' }))
      expect(screen.queryByRole('region', { name: 'Leave' })).not.toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: 'Customize' }))
      await userEvent.click(screen.getByRole('button', { name: 'Leave' }))
      await userEvent.click(screen.getByRole('button', { name: 'Done' }))
      expect(await part('Leave')).toBeInTheDocument()
      expect(JSON.parse(localStorage.getItem('home-layout:1')!).hidden).toEqual([])
    })

    test('a hidden widget stays hidden on the next visit, and only for that person', async () => {
      localStorage.setItem('home-layout:1', JSON.stringify({ order: [], hidden: ['leave'] }))
      localStorage.setItem('home-layout:2', JSON.stringify({ order: [], hidden: ['pulse'] }))
      app()
      open('/home')
      await part('Error pulse')
      expect(screen.queryByRole('region', { name: 'Leave' })).not.toBeInTheDocument()
    })

    test('moves a widget with the arrows and puts everything back with Reset', async () => {
      app()
      open('/home')
      await part('Leave')
      await userEvent.click(screen.getByRole('button', { name: 'Customize' }))
      const first = titles()
      await userEvent.click(screen.getByRole('button', { name: 'Move Error pulse earlier' }))
      expect(JSON.parse(localStorage.getItem('home-layout:1')!).order.indexOf('pulse')).toBeGreaterThan(JSON.parse(localStorage.getItem('home-layout:1')!).order.indexOf('week'))
      expect(titles()).not.toEqual(first)
      await userEvent.click(screen.getByRole('button', { name: 'Reset' }))
      expect(titles()).toEqual(first)
      expect(ids()).toBeGreaterThan(0)
    })

    test('an unreadable saved layout falls back to the default', async () => {
      localStorage.setItem('home-layout:1', '{not json')
      app()
      open('/home')
      expect(await part('Leave')).toBeInTheDocument()
    })
  })
})
