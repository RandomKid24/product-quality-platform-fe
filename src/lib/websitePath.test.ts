import { expect, test } from 'vitest'
import { appPath } from './appPath'
import { websitePath } from './websitePath'

test('gives presence the old website’s address of a screen', () => {
  expect(['/tickets/12', '/home', '/surveys/7', '/products/3/project', '/audit'].map(websitePath))
    .toEqual(['/tickets/12/', '/', '/feedback/7/', '/products/3/lifecycle/', '/dashboards/audit/'])
  for (const path of ['/tickets/12', '/surveys/7', '/products/3/project', '/products/3/dashboard', '/projects', '/audit']) expect(appPath(websitePath(path))).toBe(path)
})
