import { afterEach, expect, test, vi } from 'vitest'
import { desktopAlert } from './desktopAlert'

const shown: string[] = []
const stub = (permission: string) =>
  vi.stubGlobal('Notification', class {
    static permission = permission
    constructor(title: string) { shown.push(title) }
  })
const notice = { id: 1, title: 'Ticket assigned', body: '' }

afterEach(() => {
  shown.length = 0
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('alerts only when allowed and the person is looking elsewhere', async () => {
  const focus = vi.spyOn(document, 'hasFocus').mockReturnValue(false)
  stub('default')
  await desktopAlert(notice)
  expect(shown).toEqual([])
  stub('granted')
  await desktopAlert(notice)
  expect(shown).toEqual(['Ticket assigned'])
  focus.mockReturnValue(true)
  await desktopAlert(notice)
  expect(shown).toHaveLength(1)
})
