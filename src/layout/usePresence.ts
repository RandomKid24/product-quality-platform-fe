import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useLiveNotices, type LiveNotice } from '@/api/inbox'
import { openUrl } from '@/api/socketTest'
import type { PresenceUser } from '@/api/system'
import { toast } from '@/components/ui/toast'
import { desktopAlert } from '@/lib/desktopAlert'
import { websitePath } from '@/lib/websitePath'

const PING_MS = 25_000
const CHECK_MS = 15_000
/** No mouse, key or touch for this long means away. */
const IDLE_MS = 5 * 60_000
const MAX_RETRY_MS = 30_000
/** The server's close codes for "signed out" and "not in this company": do not try again. */
const REFUSED = [4401, 4403]
const INPUT = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']

export interface Presence {
  users: PresenceUser[]
  mode: 'connecting' | 'live' | 'reconnecting' | 'offline'
}
const START: Presence = { users: [], mode: 'connecting' }

/**
 * The one live socket: tells the team this tab is here, and hears who else is and what is new for this person.
 * There is no polling (the user's choice, to spare the server): while the socket is down it is only retried,
 * waiting longer each time.
 */
export function usePresence(company: number | undefined): Presence {
  const { pathname } = useLocation()
  const path = useRef(pathname)
  const tell = useRef(() => {})
  const [presence, setPresence] = useState(START)
  const notices = useLiveNotices()

  useEffect(() => {
    if (!company) return
    let socket: WebSocket
    let stopped = false
    let tries = 0
    let dropped = false
    let lastInput = Date.now()
    let lastSent = ''
    let ping: ReturnType<typeof setInterval> | undefined
    let again: ReturnType<typeof setTimeout> | undefined

    const idle = () => Date.now() - lastInput >= IDLE_MS
    const where = () => ({ path: websitePath(path.current), active: !document.hidden && !idle() })
    const send = (message: string) => socket?.readyState === WebSocket.OPEN && socket.send(message)
    const report = () => {
      const message = JSON.stringify({ type: 'activity', ...where() })
      if (message !== lastSent && socket?.readyState === WebSocket.OPEN) socket.send((lastSent = message))
    }
    const input = () => {
      const back = idle()
      lastInput = Date.now()
      if (back) report()
    }

    const retry = () => {
      dropped = true
      setPresence({ users: [], mode: 'reconnecting' })
      again = setTimeout(connect, Math.min(MAX_RETRY_MS, 1000 * 2 ** tries++))
    }
    const connect = async () => {
      let url: string
      try {
        url = await openUrl() // a fresh ticket each time when VITE_WS_URL is set
      } catch {
        if (!stopped) retry()
        return
      }
      if (stopped) return
      socket = new WebSocket(url)
      socket.onopen = () => {
        tries = 0
        lastSent = ''
        if (dropped) notices.catchUp()
        dropped = false
        report()
        ping = setInterval(() => send(JSON.stringify({ type: 'ping' })), PING_MS)
      }
      socket.onmessage = (event) => {
        let message: { event?: string; users?: PresenceUser[]; notification?: LiveNotice; unread?: number }
        try { message = JSON.parse(String(event.data)) } catch { return }
        if (message.event === 'presence') setPresence({ users: message.users ?? [], mode: 'live' })
        else if (message.event === 'notification' && message.notification) {
          notices.add(message.notification, message.unread ?? 0)
          toast.info(message.notification.title, message.notification.body || undefined)
          void desktopAlert(message.notification)
        }
      }
      socket.onclose = (event) => {
        clearInterval(ping)
        if (stopped) return
        // An old list would claim people are here who may have gone.
        if (REFUSED.includes(event.code)) return setPresence({ users: [], mode: 'offline' })
        retry()
      }
    }

    void connect()
    tell.current = report
    const check = setInterval(report, CHECK_MS)
    document.addEventListener('visibilitychange', report)
    for (const name of INPUT) window.addEventListener(name, input, { passive: true })
    return () => {
      stopped = true
      clearInterval(ping)
      clearInterval(check)
      clearTimeout(again)
      document.removeEventListener('visibilitychange', report)
      for (const name of INPUT) window.removeEventListener(name, input)
      tell.current = () => {}
      socket?.close()
      setPresence(START) // another company's people must not stay on screen
    }
  }, [company, notices])

  useEffect(() => {
    path.current = pathname
    tell.current()
  }, [pathname])

  return presence
}
