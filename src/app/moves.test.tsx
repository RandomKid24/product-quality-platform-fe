import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { signedIn } from '@/test/session'
import { open, server, type Answer } from '@/test/server'
import { detail, emptyList, filters, list, meta } from '@/test/tickets'

const crash = list.results[1]!
const saved = (status: string, warning: string | null = null): Answer => [200, { ...crash, status, warning }]
const one = (status: string): Answer => [200, { results: [{ ...crash, status }], count: 1, open_count: 1, page: 1, pages: 1 }]
const column = (status: string) => `GET tickets/?status=${status}&per_page=20`
const MOVE = 'POST tickets/1/status/'

/** The crash starts in "open". After a move, `lands` is where the server then lists it. */
function board(answer: Answer, lands?: string) {
  const answers: Record<string, Answer[]> = {
    'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET tickets/filters/': [[200, filters]],
    [MOVE]: [answer],
  }
  for (const { value } of meta.ticket_statuses) answers[column(value)] = [[200, emptyList]]
  answers[column('open')] = lands ? [one('open'), [200, emptyList]] : [one('open')]
  if (lands) answers[column(lands)] = [[200, emptyList], one(lands)]
  return server(answers)
}
const region = (name: string) => screen.getByRole('region', { name })
const cardIn = (name: string) => within(region(name)).queryByRole('link', { name: 'Login page crashes' })
const ready = () => screen.findByRole('link', { name: 'Login page crashes' })
async function moveByMenu(to: string) {
  await userEvent.click(screen.getByRole('button', { name: 'Move AUM-001' }))
  await userEvent.click(await screen.findByRole('menuitem', { name: to }))
}

describe('moving a card', () => {
  afterEach(() => { delete (document as { elementFromPoint?: unknown }).elementFromPoint })

  test('"Move to" saves the new status and says so', async () => {
    document.cookie = 'csrftoken=tok'
    const api = board(saved('testing'), 'testing')
    open('/tickets/board')
    await ready()
    await userEvent.click(screen.getByRole('button', { name: 'Move AUM-001' }))
    const items = (await screen.findAllByRole('menuitem')).map((i) => i.textContent)
    expect(items).toEqual(['Assigned', 'In Progress', 'Testing', 'Resolved', 'Closed']) // not where it already is
    await userEvent.click(screen.getByRole('menuitem', { name: 'Testing' }))
    expect(await screen.findByText('AUM-001 moved to Testing.')).toBeInTheDocument()
    await waitFor(() => expect(cardIn('Testing')).toBeInTheDocument())
    expect(cardIn('Open')).not.toBeInTheDocument()
    expect(api.bodyOf(MOVE)).toEqual({ status: 'testing' })
    await waitFor(() => expect(screen.getByRole('button', { name: 'Move AUM-001' })).toHaveFocus())
    expect(api.sent()).not.toContain('GET tickets/1/') // moving does not open (and mark read)
  })

  test('the card moves at once, before the server answers', async () => {
    board(saved('testing'))
    open('/tickets/board')
    await ready()
    const answer = vi.mocked(fetch).getMockImplementation()!
    let release!: () => void
    vi.mocked(fetch).mockImplementation(async (url, init) => {
      if (init!.method === 'POST') await new Promise<void>((resolve) => { release = resolve })
      return answer(url, init)
    })
    await moveByMenu('Testing')
    await waitFor(() => expect(cardIn('Testing')).toBeInTheDocument())
    expect(cardIn('Open')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Move AUM-001' })).toBeDisabled() // no second move while saving
    await act(async () => release())
  })

  test("shows the server's reminder", async () => {
    board(saved('resolved', 'Log your time for AUM-001 in the DSR.'), 'resolved')
    open('/tickets/board')
    await ready()
    await moveByMenu('Resolved')
    expect(await screen.findByText('Log your time for AUM-001 in the DSR.')).toBeInTheDocument()
  })

  test("puts the card back and shows the server's message when saving fails", async () => {
    board([404, { code: 'not_found', message: 'Not found.' }])
    open('/tickets/board')
    await ready()
    await moveByMenu('Closed')
    expect(await screen.findByText('Not found.')).toBeInTheDocument()
    await waitFor(() => expect(cardIn('Open')).toBeInTheDocument())
    expect(cardIn('Closed')).not.toBeInTheDocument()
  })

  const drag = (over: () => Element) => {
    document.elementFromPoint = () => over()
    const card = cardIn('Open')!.closest('li')!
    fireEvent.pointerDown(card, { button: 0, clientX: 10, clientY: 10, pointerType: 'mouse' })
    fireEvent.pointerMove(window, { clientX: 200, clientY: 40 })
    return () => fireEvent.pointerUp(window, { clientX: 200, clientY: 40 })
  }

  test('dragging onto another column saves the new status', async () => {
    const api = board(saved('in_progress'), 'in_progress')
    open('/tickets/board')
    await ready()
    drag(() => region('In Progress'))()
    expect(await screen.findByText('AUM-001 moved to In Progress.')).toBeInTheDocument()
    expect(api.bodyOf(MOVE)).toEqual({ status: 'in_progress' })
  })

  test('dropping on the same column, or pressing Escape, saves nothing', async () => {
    const api = board(saved('testing'))
    open('/tickets/board')
    await ready()
    drag(() => region('Open'))()
    const drop = drag(() => region('Testing'))
    fireEvent.keyDown(window, { key: 'Escape' })
    drop()
    expect(api.sent().filter((s) => s.startsWith('POST'))).toEqual([])
    expect(cardIn('Open')).toBeInTheDocument()
  })

  test('clicking a card away from its buttons opens the ticket', async () => {
    board(saved('testing'))
    const answers = vi.mocked(fetch).getMockImplementation()!
    vi.mocked(fetch).mockImplementation(async (url, init) => (String(url).includes('/tickets/1/') ? new Response(JSON.stringify(detail)) : answers(url, init)))
    const router = open('/tickets/board')
    await ready()
    await userEvent.click(within(region('Open')).getByText('AUM-001'))
    expect(router.state.location.pathname).toBe('/tickets/1')
  })
})
