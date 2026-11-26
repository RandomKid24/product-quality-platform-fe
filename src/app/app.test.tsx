import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { describe, expect, test, vi } from 'vitest'
import { App } from './App'
import { routes } from './routes'

const open = (path: string) => {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<App router={router} />)
  return router
}
// Only the status matters to the route guard; it reads no response body.
const sessionAnswers = (...statuses: number[]) => {
  let call = 0
  const f = vi.fn(async () => {
    const status = statuses[Math.min(call++, statuses.length - 1)]!
    return new Response(status < 400 ? '{}' : JSON.stringify({ code: 'x', message: `Server says ${status}` }), { status })
  })
  vi.stubGlobal('fetch', f)
  return f
}

describe('protected routes', () => {
  test.each([401, 404])('session answering %i sends you to login', async (status) => {
    sessionAnswers(status)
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

  test('an unknown address shows not found', async () => {
    sessionAnswers(401)
    open('/nope')
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })
})
