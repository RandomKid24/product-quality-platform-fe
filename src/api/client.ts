// The only file that calls fetch. Components use TanStack Query on top of typed functions built on `api`.
const BASE = '/api/web/v1'

export class ApiError extends Error {
  status: number
  code?: string
  fields?: Record<string, string[]>
  constructor(status: number, message: string, code?: string, fields?: Record<string, string[]>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export const isStatus = (error: unknown, ...statuses: number[]) =>
  error instanceof ApiError && statuses.includes(error.status)

// Read on every call: Django changes the token at login.
const csrfToken = () => document.cookie.match(/(?:^|;\s*)csrftoken=([^;]*)/)?.[1] ?? ''

export async function api<T>(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (method !== 'GET') headers['X-CSRFToken'] = csrfToken()
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(BASE + path, {
      method,
      headers,
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }

  const data = await response.json().catch(() => undefined)
  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.message ?? `Something went wrong (error ${response.status}). Try again.`,
      data?.code,
      data?.fields,
    )
  }
  return data as T
}
