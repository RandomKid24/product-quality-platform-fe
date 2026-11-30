import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { describe, expect, test, vi } from 'vitest'
import { App } from './App'
import { routes } from './routes'
import { signedIn } from '@/test/session'

const open = (path: string) => {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<App router={router} />)
  return router
}
const sessionAnswers = (...statuses: number[]) => {
  let call = 0
  const f = vi.fn(async (url: string) => {
    if (!url.endsWith('/session/')) return new Response('{}', { status: 404 }) // the shell and page ask for more
    const status = statuses[Math.min(call++, statuses.length - 1)]!
    return new Response(status < 400 ? JSON.stringify(signedIn) : JSON.stringify({ code: 'x', message: `Server says ${status}` }), { status })
  })
  vi.stubGlobal('fetch', f)
  return f
}

describe('protected routes', () => {
  test('signed out sends you to login', async () => {
    sessionAnswers(401)
    const router = open('/tickets')
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })

  test('signed in shows the app shell, and / goes to tickets', async () => {
    sessionAnswers(200)
    const router = open('/')
    expect(await screen.findByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/tickets')
  })

  test("403 shows no access with the server's message", async () => {
    sessionAnswers(403)
    open('/tickets')
    expect(await screen.findByRole('heading', { name: 'No access' })).toBeInTheDocument()
    expect(screen.getByText('Server says 403')).toBeInTheDocument()
  })

  test('a server error shows the message and can be retried', async () => {
    sessionAnswers(500, 200)
    open('/tickets')
    expect(await screen.findByText('Server says 500')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  })

  test('an unreachable server is tried again by itself', async () => {
    sessionAnswers(502, 200)
    open('/tickets')
    expect(await screen.findByRole('heading', { name: 'Cannot reach the server' })).toBeInTheDocument()
    expect(screen.getByText('Trying again in 5s')).toBeInTheDocument()
    expect(await screen.findByRole('navigation', { name: 'Main' }, { timeout: 7000 })).toBeInTheDocument()
  }, 10_000)

  test('an unknown address shows not found', async () => {
    sessionAnswers(401)
    open('/nope')
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  test('a missing session endpoint is an error, not a login page', async () => {
    sessionAnswers(404)
    open('/tickets')
    expect(await screen.findByText('Server says 404')).toBeInTheDocument()
  })
})
