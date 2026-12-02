import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { open, server } from '@/test/server'
import { signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const me = { id: signedIn.user.id, name: 'Me' }
const bea = { id: 99, name: 'Bea' }
const one = { id: 1, title: 'Pay rent', note: '', frequency: 'monthly', weekday: null, day_of_month: 1, time: '09:00', active: true, created_by: me, recipients: [me, bea], can_edit: true }
const list = { reminders: [one], people: [me, bea] }
const app = (more = {}) => server({ 'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET notifications/': [[404, {}]], 'GET reminders/': [[200, list]], ...more })

describe('reminders', () => {
  test('lists them in plain words', async () => {
    app()
    open('/reminders')
    const row = within(await screen.findByRole('list', { name: 'Reminders' })).getByRole('listitem')
    expect(row).toHaveTextContent('Pay rent')
    expect(row).toHaveTextContent('On the 1st of every month at 9:00 am')
    expect(row).toHaveTextContent('Also Bea')
  })

  test('adds one for the picked people', async () => {
    const s = app({ 'POST reminders/': [[201, list]] })
    const user = userEvent.setup()
    open('/reminders')
    await user.click((await screen.findAllByRole('button', { name: 'New reminder' }))[0]!)
    const box = await screen.findByRole('dialog')
    await user.type(within(box).getByLabelText('Remind about'), 'Stand-up')
    await user.click(within(box).getByRole('checkbox', { name: 'Bea' }))
    await user.click(within(box).getByRole('button', { name: 'Save reminder' }))
    await screen.findByText('Reminder added')
    expect(s.bodyOf('POST reminders/')).toMatchObject({ title: 'Stand-up', frequency: 'daily', time: '09:00', recipient_ids: [me.id, bea.id] })
  })
})
