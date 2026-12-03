import { render } from '@testing-library/react'
import { createElement } from 'react'
import { createMemoryRouter } from 'react-router'
import { vi } from 'vitest'
import { App } from '@/app/App'
import { routes } from '@/app/routes'

export type Answer = [status: number, body?: unknown]

/** Answers each "METHOD path" from its own queue; the last answer repeats. A key without a query matches any query. */
export function server(answers: Record<string, Answer[]>) {
  const keyOf = (url: string, init: RequestInit) => `${init.method} ${url.replace('/api/web/v1/', '')}`
  const f = vi.fn(async (url: string, init: RequestInit) => {
    const key = keyOf(url, init)
    // The presence timer is background noise: answer it and leave it out of `sent`.
    if (key.startsWith('POST presence/beat') && !answers[key]) return new Response(JSON.stringify({ users: [] }), { status: 200 })
    const queue = answers[key] ?? answers[key.split('?')[0]!]
    if (!queue) throw new Error(`unexpected request: ${key}`)
    const [status, body] = queue.length > 1 ? queue.shift()! : queue[0]!
    return new Response(status === 204 ? null : JSON.stringify(body), { status })
  })
  vi.stubGlobal('fetch', f)
  const calls = () => f.mock.calls.filter(([url, init]) => !keyOf(url, init).startsWith('POST presence/beat'))
  const sent = () => calls().map(([url, init]) => keyOf(url, init))
  const bodyOf = (key: string) => JSON.parse(calls()[sent().indexOf(key)]![1].body as string)
  return { sent, bodyOf }
}

export const open = (path: string) => {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(createElement(App, { router }))
  return router
}
