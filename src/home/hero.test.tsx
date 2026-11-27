import { act, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { periodAt } from './period'
import { TypingLine } from './TypingLine'

afterEach(() => void vi.useRealTimers())

test('the sky follows the old website’s hours', () => {
  expect([0, 11, 12, 17, 18, 20, 21, 23].map(periodAt)).toEqual(['morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening', 'night', 'night'])
})

const typed = () => document.querySelector('[aria-hidden="true"]')?.textContent ?? ''
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

test('types a line, holds it, fades it, then types the next', async () => {
  vi.useFakeTimers()
  vi.spyOn(Math, 'random').mockReturnValueOnce(0)
  const view = render(<TypingLine lines={['Hello', '', 'Bye']} />)
  await wait(55 * 2)
  expect(typed()).toBe('He')
  expect(screen.getByText('Hello')).toHaveClass('sr-only') // the whole line, with nothing announcing letters
  await wait(55 * 3)
  expect(typed()).toBe('Hello')
  await wait(6500)
  expect(view.container.firstChild).toHaveClass('is-fading')
  await wait(600 + 350 + 55)
  expect(typed()).toBe('Bye'.slice(0, 2))
  view.unmount()
  expect(vi.getTimerCount()).toBe(0)
})

test('with reduced motion one whole line stays', () => {
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  render(<TypingLine lines={['Only this']} />)
  expect(typed()).toBe('Only this')
  expect(vi.getTimerCount()).toBe(0)
})

test('shows nothing when there are no lines', () => {
  const view = render(<TypingLine lines={[]} />)
  expect(view.container).toHaveTextContent('')
})
