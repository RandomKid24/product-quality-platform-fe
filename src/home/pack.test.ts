import { expect, test } from 'vitest'
import { pack } from '@/home/layout'

const n = (count: number) => Array.from({ length: count }, () => ({ wide: false }))

test('every row is filled', () => {
  expect(pack(n(3), 6, 2, 4)).toEqual([2, 2, 2])
  expect(pack(n(2), 6, 2, 4)).toEqual([3, 3])
  expect(pack(n(1), 6, 2, 4)).toEqual([6])
  expect(pack(n(4), 6, 2, 4)).toEqual([2, 2, 2, 6])
  expect(pack([{ wide: true }, { wide: false }, { wide: false }], 6, 2, 4)).toEqual([4, 2, 6])
  expect(pack(n(3), 2, 1, 2)).toEqual([1, 1, 2])
})
