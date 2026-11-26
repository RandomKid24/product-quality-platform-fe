import { describe, expect, test, vi } from 'vitest'
import { ApiError, api } from './client'

const stubFetch = (status: number, body?: unknown) => {
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
    new Response(body === undefined ? null : typeof body === 'string' ? body : JSON.stringify(body), { status }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}
const headers = (m: ReturnType<typeof stubFetch>, call = 0) => new Headers(m.mock.calls[call]![1].headers)

describe('api', () => {
  test('calls under /api/web/v1 with the session cookie, and sends no CSRF header on GET', async () => {
    document.cookie = 'csrftoken=abc'
    const f = stubFetch(200, { ok: true })
    await expect(api('GET', '/thing/')).resolves.toEqual({ ok: true })
    expect(f.mock.calls[0]![0]).toBe('/api/web/v1/thing/')
    expect(f.mock.calls[0]![1].credentials).toBe('include')
    expect(headers(f).has('X-CSRFToken')).toBe(false)
  })

  test.each(['POST', 'PATCH', 'DELETE'] as const)('%s reads the CSRF cookie fresh each time', async (method) => {
    const f = stubFetch(204)
    document.cookie = 'csrftoken=first'
    await api(method, '/thing/')
    document.cookie = 'csrftoken=second'
    await api(method, '/thing/')
    expect(headers(f, 0).get('X-CSRFToken')).toBe('first')
    expect(headers(f, 1).get('X-CSRFToken')).toBe('second')
  })

  test('sends a JSON body', async () => {
    const f = stubFetch(200, {})
    await api('POST', '/thing/', { a: 1 })
    expect(f.mock.calls[0]![1].body).toBe('{"a":1}')
    expect(headers(f).get('Content-Type')).toBe('application/json')
  })

  test("keeps the server's code, message and fields", async () => {
    stubFetch(400, { code: 'invalid', message: 'Name is required.', fields: { name: ['Required'] } })
    await expect(api('POST', '/thing/')).rejects.toMatchObject({
      status: 400, code: 'invalid', message: 'Name is required.', fields: { name: ['Required'] },
    })
  })

  test('gives plain words when an error is not JSON', async () => {
    stubFetch(404, '<h1>Not Found</h1>')
    const error = await api('GET', '/missing/').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, message: 'Something went wrong (error 404). Try again.' })
  })

  test('reports a network failure as status 0', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    await expect(api('GET', '/thing/')).rejects.toMatchObject({ status: 0 })
  })

  const expired = { code: 'csrf_failed', message: 'Your page has expired. Reload and try again.' }
  const inTurn = (...answers: [number, unknown][]) => {
    const f = vi.fn(async (url: string, init: RequestInit) => {
      const [status, body] = answers.shift()!
      if (url.endsWith('/session/') && init.method === 'GET') document.cookie = 'csrftoken=fresh'
      return new Response(status === 204 ? null : JSON.stringify(body), { status })
    })
    vi.stubGlobal('fetch', f)
    return f
  }

  test('an expired CSRF token: gets the session, re-reads the cookie and retries once', async () => {
    document.cookie = 'csrftoken=stale'
    const f = inTurn([403, expired], [401, { code: 'not_authenticated', message: 'x' }], [200, { ok: true }])
    await expect(api('POST', '/thing/', { a: 1 })).resolves.toEqual({ ok: true })
    expect(f.mock.calls.map(([url, init]) => `${init.method} ${url}`)).toEqual([
      'POST /api/web/v1/thing/', 'GET /api/web/v1/session/', 'POST /api/web/v1/thing/',
    ])
    expect(headers(f as never, 2).get('X-CSRFToken')).toBe('fresh')
    expect(f.mock.calls[2]![1].body).toBe('{"a":1}')
  })

  test('a second CSRF failure is not retried again', async () => {
    const f = inTurn([403, expired], [200, {}], [403, expired])
    await expect(api('POST', '/thing/')).rejects.toMatchObject({ code: 'csrf_failed' })
    expect(f).toHaveBeenCalledTimes(3)
  })
})
