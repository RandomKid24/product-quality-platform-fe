import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { open, server, type Answer } from '@/test/server'
import { signedIn } from '@/test/session'

const info = { version: '1.100.0', latest_release: '1.100.0', name: 'Jacamar', latest_release_date: '2026-11-27', has_unreleased: false, release_count: 2 }
const section = (slug: string, label: string, item: string) => ({ name: label, label, slug, count: 1, items: [item] })
// Two releases with the same tag and date, as the real log can have.
const release = (heading: string, sections: ReturnType<typeof section>[]) =>
  ({ tag: '1.100.0', name: 'Jacamar', date: '2026-11-27', title: heading, heading, released: true, summary: 'A <strong>bold</strong> summary.', item_count: sections.length, sections })
const log = { ...info, releases: [
  release('First batch', [section('added', 'New', '<strong>Boards.</strong> Drag cards.'), section('fixed', 'Fixed', 'A typo.')]),
  release('Second batch', [section('fixed', 'Fixed', 'A crash.')]),
] }
const app = (changelog: Answer[]) => server({ 'GET session/': [[200, signedIn]], 'GET version/': [[200, info]], 'GET changelog/': changelog })
const openNews = async () => userEvent.click((await screen.findAllByRole('button', { name: "Version 1.100.0, what's new" }))[0]!)

describe("what's new", () => {
  test('asks for the log only when opened, shows it and filters by section', async () => {
    const api = app([[200, log]])
    open('/tickets/abc')
    await screen.findAllByRole('button', { name: "Version 1.100.0, what's new" })
    expect(api.sent()).not.toContain('GET changelog/')
    await openNews()
    const first = await screen.findByRole('region', { name: 'Version 1.100.0: First batch' })
    expect(first).toHaveTextContent('Jacamar')
    expect(first).toHaveTextContent('27 Nov 2026')
    expect(first).not.toHaveTextContent('<strong>')
    expect(within(first).getByText('bold').tagName).toBe('STRONG')
    expect(within(first).getByText('Boards.')).toHaveClass('block')
    const filters = screen.getByRole('group', { name: 'Show' })
    expect(within(filters).getAllByRole('button').map((b) => b.textContent?.trim())).toEqual(['All', 'New', 'Fixed'])
    await userEvent.click(within(filters).getByRole('button', { name: 'New' }))
    expect(screen.queryByRole('region', { name: 'Version 1.100.0: Second batch' })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Version 1.100.0: First batch' })).not.toHaveTextContent('A typo.')
  })

  test('shows the server message and tries again, then the empty state', async () => {
    app([[429, { message: 'Too many requests.' }], [200, { ...info, releases: [] }]])
    open('/tickets/abc')
    await openNews()
    expect(await screen.findByText('Too many requests.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('No releases listed yet')).toBeInTheDocument()
  })
})
