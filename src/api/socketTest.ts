import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '@/api/client'

export type SocketState = 'idle' | 'connecting' | 'open' | 'closed'
export interface OnlineUser { user_id: number; name: string; username: string; role: string; status: string; activity: string }
export interface LogLine { id: number; at: Date; kind: 'info' | 'in' | 'out' | 'error'; text: string }

/**
 * The page's own origin (the dev proxy carries `/ws/presence/`), unless VITE_WS_URL names the backend.
 * Vercel rewrites cannot carry a WebSocket, so a Vercel build sets VITE_WS_URL=wss://<backend>/ws/presence/
 * and signs in with a short-lived ticket, because the session cookie belongs to the page's host.
 */
const WS_URL = import.meta.env.VITE_WS_URL as string | undefined
export const socketUrl = () => WS_URL || `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/ws/presence/`
export const openUrl = async () => {
  if (!WS_URL) return socketUrl()
  const { ticket } = await api<{ ticket: string }>('POST', '/presence/ticket/')
  return `${WS_URL}?ticket=${encodeURIComponent(ticket)}`
}

/** Why a close happens. A browser says 1006 for any refusal before the socket opens. */
export function closeReason(code: number) {
  if (code === 1006) return 'Refused or dropped before it opened: not signed in, no company, a blocked origin, or the server cannot be reached.'
  if (code === 4401) return 'Not signed in.'
  if (code === 4403) return 'No company, or removed from it.'
  if (code === 1000 || code === 1005) return 'Closed.'
  return `Closed with code ${code}.`
}

/** A hand-run check of the live presence socket. It never reconnects by itself. */
export function useSocketTest() {
  const ws = useRef<WebSocket | null>(null)
  const next = useRef(1)
  const [state, setState] = useState<SocketState>('idle')
  const [users, setUsers] = useState<OnlineUser[]>([])
  const [log, setLog] = useState<LogLine[]>([])
  const [problem, setProblem] = useState<string | null>(null)

  const add = useCallback((kind: LogLine['kind'], text: string) => {
    setLog((l) => [{ id: next.current++, at: new Date(), kind, text }, ...l].slice(0, 100))
  }, [])

  const disconnect = useCallback(() => { ws.current?.close(1000) }, [])

  const connect = useCallback(async () => {
    if (ws.current && ws.current.readyState <= WebSocket.OPEN) return
    setProblem(null)
    setState('connecting')
    add('info', `Connecting to ${socketUrl()}`)
    let url: string
    try { url = await openUrl() } catch (e) {
      setState('closed')
      setProblem(e instanceof Error ? e.message : 'Could not get a socket ticket.')
      add('error', 'No socket ticket: sign in again.')
      return
    }
    const s = new WebSocket(url)
    ws.current = s
    s.onopen = () => { setState('open'); add('info', 'Open') }
    s.onerror = () => add('error', 'Error')
    s.onmessage = (e) => {
      add('in', String(e.data))
      try {
        const m = JSON.parse(String(e.data)) as { event?: string; users?: OnlineUser[] }
        if (m.event === 'presence' && Array.isArray(m.users)) setUsers(m.users)
      } catch { /* shown in the log as it came */ }
    }
    s.onclose = (e) => {
      if (ws.current === s) ws.current = null
      setState('closed')
      setUsers([])
      const why = closeReason(e.code)
      if (e.code !== 1000) setProblem(why)
      add(e.code === 1000 ? 'info' : 'error', `Closed (${e.code}). ${why}`)
    }
  }, [add])

  const ping = useCallback(() => {
    if (ws.current?.readyState !== WebSocket.OPEN) return
    ws.current.send(JSON.stringify({ type: 'ping' }))
    add('out', '{"type":"ping"}')
  }, [add])

  useEffect(() => () => ws.current?.close(1000), [])

  return { state, users, log, problem, connect, disconnect, ping, clear: () => setLog([]) }
}
