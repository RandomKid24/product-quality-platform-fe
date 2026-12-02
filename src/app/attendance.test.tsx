import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { corrections, dev, mine, record, teamDay } from '@/test/attendance'
import { open, server, type Answer } from '@/test/server'
import { permissionsFor, signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const member = { ...signedIn, company: { id: 1, name: 'Acme Corp', role: 'developer' as const }, permissions: permissionsFor('developer') }
const app = (more: Record<string, Answer[]> = {}) =>
  server({ 'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET notifications/': [[404, {}]], 'GET attendance/me/': [[200, mine]], ...more })
const nav = () => screen.getByRole('navigation', { name: 'Attendance pages' })

describe('my attendance', () => {
  test('punches with the note and shows what the server said', async () => {
    const s = app({ 'POST attendance/punch/': [[200, { action: 'checked_in', message: 'Checked in at 10:02 am.', today: record }]] })
    const user = userEvent.setup()
    open('/attendance')
    await user.click(await screen.findByRole('button', { name: 'Add a note' }))
    await user.type(screen.getByLabelText('Note (optional)'), 'From home')
    await user.click(screen.getByRole('button', { name: 'Punch in' }))
    expect(await screen.findByText('Checked in at 10:02 am.')).toBeInTheDocument()
    expect(s.bodyOf('POST attendance/punch/')).toEqual({ notes: 'From home' })
    expect(screen.getByRole('listitem', { name: '26 Nov 2026' })).toHaveTextContent('in 10:20 am, out 7:00 pm')
  })

  test('checking out asks first, then shows what the server saved', async () => {
    const open_ = { ...record, check_out: null, is_open: true, worked_minutes: 190 }
    const s = app({
      'GET attendance/me/': [[200, { ...mine, today: open_ }]],
      'POST attendance/punch/': [[200, { action: 'checked_out', message: 'Checked out. 8h 40m logged today.', today: { ...record, worked_minutes: 520 } }]],
    })
    const user = userEvent.setup()
    open('/attendance')
    await user.click(await screen.findByRole('button', { name: 'Punch out' }))
    let box = await screen.findByRole('dialog')
    expect(box).toHaveTextContent('3h 10m')
    expect(box).toHaveTextContent('This is less than a full day.')
    await user.click(within(box).getByRole('button', { name: 'Keep working' }))
    expect(s.sent()).not.toContain('POST attendance/punch/')

    await user.click(screen.getByRole('button', { name: 'Punch out' }))
    box = await screen.findByRole('dialog')
    await user.click(within(box).getByRole('button', { name: 'Check out' }))
    expect(await within(box).findByRole('heading', { name: 'You are checked out' })).toBeInTheDocument()
    expect(box).toHaveTextContent('8h 40m')
    expect(box).toHaveTextContent('7:00 pm')
    expect(s.sent().filter((k) => k === 'POST attendance/punch/')).toHaveLength(1)
  })

  test('says there are no corrections, and offers a new one', async () => {
    app({ 'GET attendance/me/': [[200, { ...mine, corrections: [] }]] })
    open('/attendance')
    expect(await screen.findByText('No corrections')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'All corrections' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'New correction' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('Ask for a correction')
  })

  test('after checking out, a mistake can be reported with the reason filled in', async () => {
    app({ 'GET attendance/me/': [[200, { ...mine, today: record }]] })
    open('/attendance')
    expect(screen.queryByRole('button', { name: 'Punch in' })).not.toBeInTheDocument()
    await userEvent.click(await screen.findByRole('button', { name: /Checked out by mistake/ }))
    const box = await screen.findByRole('dialog')
    expect(within(box).getByLabelText('Reason')).toHaveValue('I checked out by mistake.')
    expect(within(box).getByRole('button', { name: 'I am still working' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(box).queryByRole('button', { name: 'Add check-out time' })).not.toBeInTheDocument()
  })

  test('a punch that changed nothing still says why', async () => {
    app({ 'POST attendance/punch/': [[200, { action: 'too_soon', message: 'You just checked in.', today: record }]] })
    const user = userEvent.setup()
    open('/attendance')
    await user.click(await screen.findByRole('button', { name: 'Punch in' }))
    expect(await screen.findByText('You just checked in.')).toBeInTheDocument()
  })

  test("a colleague's page has no punch button, and an owner can edit it", async () => {
    app({ 'GET attendance/me/': [[200, { ...mine, person: dev, can_punch: false, missing_checkouts: [] }]] })
    open('/attendance?user_id=42')
    await screen.findByRole('heading', { name: 'Dev Rao' })
    expect(screen.queryByRole('button', { name: /Check (in|out)/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit 26 Nov 2026' })).toBeInTheDocument()
  })

  test('a member sees no team pages', async () => {
    app({ 'GET session/': [[200, member]] })
    open('/attendance')
    await screen.findByRole('listitem', { name: '26 Nov 2026' })
    expect(within(nav()).queryByRole('link', { name: 'Team' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Payslips' })).toHaveAttribute('href', '/payroll/me')
    expect(screen.queryByRole('link', { name: 'Payroll' })).not.toBeInTheDocument()
  })

  test('a member who opens the team page sees why not', async () => {
    const api = app({ 'GET session/': [[200, member]] })
    open('/attendance/team')
    expect(await screen.findByText('Only people who manage attendance can open this.')).toBeInTheDocument()
    expect(api.sent()).not.toContain('GET attendance/team/')
  })
})

describe('corrections', () => {
  test('asks with plain times, and shows a refusal as written', async () => {
    const s = app({ 'GET attendance/corrections/': [[200, { ...corrections, pending: [] }]], 'POST attendance/corrections/': [[400, { code: 'invalid', message: 'You already have a request for that day.' }]] })
    const user = userEvent.setup()
    open('/attendance/corrections')
    await user.click(await screen.findByRole('button', { name: 'Ask for a correction' }))
    const dialog = screen.getByRole('dialog')
    // Nothing is filled in until it is asked for.
    await user.click(within(dialog).getByRole('button', { name: 'Add check-in time' }))
    await user.type(within(dialog).getByRole('spinbutton', { name: 'Hour' }), '10')
    await user.type(within(dialog).getByLabelText('Reason'), 'Forgot')
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))
    expect(await within(dialog).findByText('You already have a request for that day.')).toBeInTheDocument()
    expect(s.bodyOf('POST attendance/corrections/')).toMatchObject({ check_in: '10:00', check_out: '', out_next_day: false, reason: 'Forgot' })
  })

  test('approving one already decided shows the message, closes and reloads', async () => {
    const s = app({ 'GET attendance/corrections/': [[200, corrections], [200, { ...corrections, pending: [] }]], 'POST attendance/corrections/5/approve/': [[409, { code: 'conflict', message: 'That request has already been dealt with.' }]] })
    const user = userEvent.setup()
    open('/attendance/corrections')
    expect(await screen.findByText('<b>forgot</b>')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Approve' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Approve' }))
    expect(await screen.findByText('That request has already been dealt with.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await screen.findByText('Nothing is waiting')).toBeInTheDocument()
    expect(s.sent().filter((call) => call === 'GET attendance/corrections/')).toHaveLength(2)
  })

  test('no decide buttons when the server says you cannot', async () => {
    app({ 'GET attendance/corrections/': [[200, { ...corrections, pending: [{ ...corrections.pending[0], can_decide: false }] }]] })
    open('/attendance/corrections')
    expect(await screen.findByText('Another owner or admin has to decide this.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument()
  })
})

describe('editing a day', () => {
  const edit = async () => {
    const user = userEvent.setup()
    open('/attendance/team?date=2026-11-26')
    await user.click(await screen.findByRole('button', { name: "Edit Dev Rao's day" }))
    const dialog = screen.getByRole('dialog')
    await within(dialog).findByLabelText('Check-in')
    return { user, dialog }
  }
  const answers = { 'GET attendance/team/': [[200, teamDay]] as Answer[], 'GET attendance/records/7/': [[200, record]] as Answer[], 'PATCH attendance/records/7/': [[200, record]] as Answer[] }

  test('fills in office time and sends only what changed', async () => {
    const s = app(answers)
    const { user, dialog } = await edit()
    expect(within(dialog).getByLabelText('Check-in')).toHaveAccessibleDescription('26 Nov 2026, 10:20 am')
    await user.type(within(dialog).getByLabelText('Notes'), 'Badge broke')
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(s.sent()).toContain('PATCH attendance/records/7/'))
    expect(s.bodyOf('PATCH attendance/records/7/')).toEqual({ notes: 'Badge broke' })
  })

  test('asks before clearing a time', async () => {
    const s = app(answers)
    const { user, dialog } = await edit()
    await user.click(within(dialog).getByRole('button', { name: 'Clear check-out' }))
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }))
    expect(await within(dialog).findByText(/removes the check-out time/)).toBeInTheDocument()
    expect(s.sent()).not.toContain('PATCH attendance/records/7/')
    await user.click(within(dialog).getByRole('button', { name: 'Clear and save' }))
    await waitFor(() => expect(s.sent()).toContain('PATCH attendance/records/7/'))
    expect(s.bodyOf('PATCH attendance/records/7/')).toEqual({ check_out: '' })
  })

  test('adds a missing day, with the server message under its box', async () => {
    const s = app({ 'GET attendance/team/': [[200, teamDay]], 'POST attendance/records/': [[400, { code: 'invalid', message: 'Say why you are adding this day.', fields: { notes: ['Say why you are adding this day.'] } }]] })
    const user = userEvent.setup()
    open('/attendance/team?date=2026-11-26')
    await user.click(await screen.findByRole('button', { name: "Add owner's day" }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByLabelText('Check-in'))
    // The calendar opens on the day being added; picking it fills in the usual start time.
    await user.click(await screen.findByRole('button', { name: /November 26, 2026/ }))
    await user.type(screen.getByRole('spinbutton', { name: 'Hour' }), '10', { skipClick: false })
    expect(within(dialog).getByLabelText('Check-in', { selector: 'button' })).toHaveAccessibleDescription('26 Nov 2026, 10:00 am')
    await user.keyboard('{Escape}')
    await user.click(within(dialog).getByRole('button', { name: 'Add day' }))
    expect(await within(dialog).findByText('Say why you are adding this day.')).toBeInTheDocument()
    expect(s.bodyOf('POST attendance/records/')).toEqual({ user_id: 1, date: '2026-11-26', check_in: '2026-11-26T10:00', notes: '' })
  })
})
