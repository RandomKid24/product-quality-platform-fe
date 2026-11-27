import { expect, test } from 'vitest'
import { skyAt } from './Sky'

test('the sky follows the office hour', () => {
  expect([4, 5, 11, 12, 16, 17, 19, 20, 0].map(skyAt)).toEqual(['night', 'morning', 'morning', 'day', 'day', 'evening', 'evening', 'night', 'night'])
})
