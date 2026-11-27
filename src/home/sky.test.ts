import { expect, test } from 'vitest'
import { skyAt } from './Sky'

test('the sky follows the office hour', () => {
  expect([4, 5, 11, 12, 17, 18, 20, 21, 0].map(skyAt)).toEqual(['night', 'morning', 'morning', 'day', 'day', 'evening', 'evening', 'night', 'night'])
})
