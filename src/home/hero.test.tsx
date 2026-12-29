import { expect, test } from 'vitest'
import type { HomeData } from '@/api/home'
import { periodAt } from './period'
import { home } from '@/test/home'
import { dayLines, heroLines } from './lines'

test('the sky follows the old website’s hours', () => {
  expect([0, 11, 12, 17, 18, 20, 21, 23].map(periodAt)).toEqual(['morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening', 'night', 'night'])
})

const data = home as unknown as HomeData

test('writes lines from the server’s own figures, in the right number', () => {
  const lines = dayLines(data)
  expect(lines).toContain('1 ticket is past the due date. Start there.')
  expect(lines).toContain('9 open tickets have your name on them.')
  expect(lines).toContain('4 days on time in a row. Keep it going.')
  expect(lines).toContain('Your DSR today: 2h 30m of 8h.')
  expect(lines).toContain('1 leave request of yours is waiting for an answer.')
  expect(lines).toContain('1 person is working right now.')
})

test('a holiday is named, and asks for no DSR', () => {
  const lines = dayLines({ ...data, attendance: { ...data.attendance, holiday: 'Diwali' } })
  expect(lines).toContain('Today is a holiday: Diwali. Enjoy the day off.')
  expect(lines.join(' ')).not.toContain('Your DSR today')
})

test('a day off says so and leaves the DSR out; a member gets no company lines', () => {
  const lines = dayLines({ ...data, admin: null, due_soon: [], my_ticket_count: 0, pending_leave: 0, attendance: { ...data.attendance, is_weekly_off: true } })
  expect(lines[0]).toMatch(/weekly off/)
  expect(lines.join(' ')).not.toMatch(/DSR|waiting for your|working right now|due/)
  expect(lines).toContain('No open tickets for you. Enjoy the quiet.')
})

test('facts and greetings take turns, and the roll picks the first greeting', () => {
  const two = { ...data, greetings: { ...data.greetings, evening: ['First', '', 'Second'] } }
  expect(heroLines(two, 'evening', 0).slice(0, 4)).toEqual([dayLines(data)[0], 'First', dayLines(data)[1], 'Second'])
  expect(heroLines(two, 'evening', 0.9)[1]).toBe('Second')
})
