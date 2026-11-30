import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { open, server, type Answer } from '@/test/server'
import { signedIn } from '@/test/session'

const info = { version: '1.100.0', latest_release: '1.100.0', name: 'Jacamar', latest_release_date: '2026-11-27', has_unreleased: false, release_count: 2 }
const section = (slug: string, label: string, item: string) => ({ name: label, label, slug, count: 1, items: [item] })
const release = (tag: string, date: string, heading: string, sections: ReturnType<typeof section>[]) =>
  ({ tag, name: 'Jacamar', date, title: heading, heading, released: true, summary: 'A <strong>bold</strong> summary.', item_count: sections.length, sections })
const log = { ...info, releases: [
  release('1.100.0', '2026-11-27', 'First batch', [section('fixed', 'Fixed', 'A typo.')]),
  release('1.97.0', '2026-11-27', 'Second batch', [section('added', 'New', '<strong>Boards.</strong> Drag cards.'), section('fixed', 'Fixed', 'A crash.')]),
  release('1.95.2', '2026-11-26', 'Alone that day', [section('fixed', 'Fixed', 'An old bug.')]),
] }
const app = (changelog: Answer[]) => server({ 'GET session/': [[200, signedIn]], 'GET version/': [[200, info]], 'GET changelog/': changelog })
const openNews = async () => userEvent.click((await screen.findAllByRole('button', { name: "What's new" }))[0]!)

describe("what's new", () => {
  test('asks for the log only when opened, and shows one entry for each day', async () => {
    const api = app([[200, log]])
    open('/tickets/abc')
    await screen.findAllByRole('button', { name: "What's new" })
    expect(api.sent()).not.toContain('GET changelog/')
    await openNews()
    // Counted from the oldest day (1.0.0); a day with something new is the next middle number.
    const day = await screen.findByRole('region', { name: 'Version 1.1.0: 27 Nov 2026' })
    expect(within(day).getAllByRole('heading', { level: 4 }).map((h) => h.textContent)).toEqual(['New', 'Fixed'])
    expect(within(day).getAllByRole('listitem')).toHaveLength(3)
    expect(day).not.toHaveTextContent('<strong>')
    expect(within(day).getByText('Boards.')).toHaveClass('block')
    expect(screen.queryByRole('region', { name: /1\.97/ })).not.toBeInTheDocument()
    expect(screen.getByText('You are on version 1.1.0.')).toBeInTheDocument()
    // A day with one release keeps its own title and summary.
    const single = screen.getByRole('region', { name: 'Version 1.0.0: Alone that day' })
    expect(within(single).getByText('bold').tagName).toBe('STRONG')
    expect(single).toHaveTextContent('26 Nov 2026')
    expect(screen.queryByRole('group', { name: 'Show' })).not.toBeInTheDocument()
  })

  test('a day with only fixes is the next last number', async () => {
    app([[200, { ...log, releases: [
      release('1.99.0', '2026-11-28', 'Fixes only', [section('fixed', 'Fixed', 'One.')]),
      ...log.releases,
    ] }]])
    open('/tickets/abc')
    await openNews()
    expect(await screen.findByRole('region', { name: 'Version 1.1.1: Fixes only' })).toBeInTheDocument()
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
