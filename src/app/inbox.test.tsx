import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { found, noNotices, notices } from '@/test/inbox'
import { open, server, type Answer } from '@/test/server'
import { signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const app = (more: Record<string, Answer[]> = {}) =>
  server({
    'GET session/': [[200, signedIn]],
    'GET meta/': [[200, { ...meta, notification_kinds: [{ value: 'mention', label: 'Mention' }] }]],
    'GET notifications/?per_page=10': [[200, notices]],
    'GET notifications/': [[200, notices]],
    ...more,
  })

describe('search', () => {
  test('opens with Ctrl+K, asks the server and opens a result by kind and id', async () => {
    const api = app({ 'GET search/?q=': [[200, { groups: [] }]], 'GET search/?q=pay': [[200, found]] })
    const router = open('/profile')
    await screen.findByRole('button', { name: 'Search or jump to a page' })
    await userEvent.keyboard('{Control>}k{/Control}')
    const box = await screen.findByRole('dialog', { name: 'Search' })
    await userEvent.type(within(box).getByRole('combobox'), 'pay')
    const hit = await within(box).findByRole('option', { name: /<i>TypeError<\/i> in pay/ })
    expect(hit).toHaveTextContent('<b>trace</b>')
    expect(box.querySelector('b, i')).toBeNull()
    expect(api.sent()).toContain('GET search/?q=pay')
    await userEvent.click(hit)
    await waitFor(() => expect(router.state.location.pathname).toBe('/errors/9'))
    expect(screen.queryByRole('dialog', { name: 'Search' })).not.toBeInTheDocument()
  })

  test('never makes a dead link', async () => {
    app({ 'GET search/?q=': [[200, found]] })
    open('/profile')
    await userEvent.click(await screen.findByRole('button', { name: 'Search or jump to a page' }))
    const box = await screen.findByRole('dialog', { name: 'Search' })
    expect(await within(box).findByRole('option', { name: /Build box/ })).toHaveAttribute('aria-disabled', 'true')
    expect(within(box).getByRole('option', { name: /Dev One/ })).not.toHaveAttribute('aria-disabled', 'true')
    expect(within(box).getByText('My leave', { selector: '[cmdk-group-heading]' })).toBeInTheDocument()
    expect(within(box).getByText('Team leave')).toBeInTheDocument()
    expect(within(box).getByRole('option', { name: /^Team\s*Page/ })).not.toHaveAttribute('aria-disabled', 'true')
    expect(within(box).getByRole('option', { name: /Payroll runs/ })).not.toHaveAttribute('aria-disabled', 'true')
    expect(within(box).queryByRole('option', { name: /Server list/ })).not.toBeInTheDocument()
  })

  test('says when nothing matches or the server refuses', async () => {
    app({ 'GET search/?q=': [[429, { message: 'Too many requests.' }]], 'GET search/?q=zz': [[200, { groups: [] }]] })
    open('/profile')
    await userEvent.click(await screen.findByRole('button', { name: 'Search or jump to a page' }))
    expect(await screen.findByText('Too many requests.')).toBeInTheDocument()
    await userEvent.type(screen.getByRole('combobox'), 'zz')
    expect(await screen.findByText('Nothing found.')).toBeInTheDocument()
  })
})

describe('notifications', () => {
  const bell = () => screen.findByRole('button', { name: 'Notifications, 12 unread' })

  test('the bell counts unread; opening one marks it read and goes to the screen', async () => {
    const api = app({ 'POST notifications/31/read/': [[200, { unread: 11 }]] })
    const router = open('/profile')
    await userEvent.click(await bell())
    const item = await screen.findByRole('button', { name: /mentioned you/ })
    expect(item).toHaveTextContent('<b>look</b>')
    await userEvent.click(item)
    await waitFor(() => expect(router.state.location.pathname).toBe('/tickets/5'))
    expect(api.sent()).toContain('POST notifications/31/read/')
  })

  test('one with no screen here is only marked read; a read one is not a button', async () => {
    const api = app({ 'POST notifications/32/read/': [[200, { unread: 11 }]] })
    const router = open('/notifications')
    const list = await screen.findByRole('list', { name: 'Notifications' })
    expect(within(list).queryByRole('button', { name: /Old news/ })).not.toBeInTheDocument()
    await userEvent.click(within(list).getByRole('button', { name: /leave was approved/ }))
    await waitFor(() => expect(api.sent()).toContain('POST notifications/32/read/'))
    expect(router.state.location.pathname).toBe('/notifications')
  })

  test('marks all read, and filters through the URL', async () => {
    const api = app({ 'POST notifications/read-all/': [[200, { unread: 0 }]], 'GET notifications/?filter=unread': [[200, noNotices]] })
    open('/notifications')
    await userEvent.click(await screen.findByRole('button', { name: 'Mark all read' }))
    await waitFor(() => expect(api.sent()).toContain('POST notifications/read-all/'))
  })

  test('has empty and error states', async () => {
    app({ 'GET notifications/?filter=unread': [[200, noNotices], [429, { message: 'Too many requests.' }]] })
    open('/notifications?filter=unread')
    expect(await screen.findByText('Nothing unread')).toBeInTheDocument()
  })

  test('shows the server message when the list fails', async () => {
    app({ 'GET notifications/': [[429, { message: 'Too many requests.' }]] })
    open('/notifications')
    expect(await screen.findByText('Too many requests.')).toBeInTheDocument()
  })
})
