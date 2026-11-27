import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { sendBeat } from '@/api/system'
import { websitePath } from '@/lib/websitePath'

const BEAT_MS = 25_000
/** The server's close codes for "signed out" and "not in this company": do not carry on another way. */
const REFUSED = [4401, 4403]

/** Tells the team this tab is here: over the socket, or by posting every 25 seconds when the socket cannot be used. */
export function usePresence(company: number | undefined) {
  const { pathname } = useLocation()
  const path = useRef(pathname)
  const tell = useRef(() => {})

  useEffect(() => {
    if (!company) return
    const tab = Math.random().toString(36).slice(2, 12)
    let beating = false
    let stopped = false
    let timer: ReturnType<typeof setInterval>
    const where = () => ({ path: websitePath(path.current), active: !document.hidden })
    const beat = () => void sendBeat({ tab, ...where() }).catch(() => {}) // presence is never worth an error on screen
    const socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/presence/`)
    const send = (message: object) => socket.readyState === WebSocket.OPEN && socket.send(JSON.stringify(message))
    const activity = () => { if (!beating) send({ type: 'activity', ...where() }) }
    socket.onopen = () => {
      activity()
      timer = setInterval(() => send({ type: 'ping' }), BEAT_MS)
    }
    socket.onclose = (event) => {
      if (stopped || REFUSED.includes(event.code)) return clearInterval(timer)
      clearInterval(timer)
      beating = true
      beat()
      timer = setInterval(beat, BEAT_MS)
    }
    tell.current = activity
    document.addEventListener('visibilitychange', activity)
    return () => {
      stopped = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', activity)
      tell.current = () => {}
      socket.close()
    }
  }, [company])

  useEffect(() => {
    path.current = pathname
    tell.current()
  }, [pathname])
}
