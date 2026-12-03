import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { api, ApiError } from '@/api/client'
import { useLiveNotices } from '@/api/inbox'
import type { PresenceUser } from '@/api/system'
import { websitePath } from '@/lib/websitePath'

// The server forgets a tab after 75 seconds (STALE_AFTER in apps/presence/service.py), so every wait stays under that,
// jitter included. Each beat costs the server a few small queries; everything below is about sending fewer.
/** Tab in view and in use. */
const ACTIVE_MS = 45_000
/** Tab hidden, or no input for 5 minutes: it only needs to stay on the list as "away". */
const AWAY_MS = 60_000
const JITTER = 0.1
/** Server trouble: wait twice as long each time, up to this. */
const MAX_BACKOFF_MS = 5 * 60_000
/** Switching tabs or pages quickly must not send a beat each time. */
const MIN_GAP_MS = 10_000
/** The bell is asked again this often while the tab is in view. */
const BELL_MS = 3 * 60_000
const IDLE_MS = 5 * 60_000
const INPUT = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']

export interface Presence {
  users: PresenceUser[]
  mode: 'connecting' | 'live' | 'reconnecting' | 'offline'
}
const START: Presence = { users: [], mode: 'connecting' }

/**
 * Who is online and the bell, on a light timer (the user's choice over a socket): one small POST about every 45
 * seconds while the tab is in use, every 60 while it is hidden or idle, none while the browser is offline, and
 * a longer wait after each failure. Signed out (401, 403) stops it.
 */
export function usePresence(company: number | undefined): Presence {
  const { pathname } = useLocation()
  const path = useRef(pathname)
  const soon = useRef(() => {})
  const [presence, setPresence] = useState(START)
  const notices = useLiveNotices()

  useEffect(() => {
    if (!company) return
    const tab = Math.random().toString(36).slice(2, 12)
    let stopped = false
    let sending = false
    let fails = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let lastSent = 0
    let lastInput = Date.now()
    let lastBell = Date.now()
    let shown = ''

    const idle = () => Date.now() - lastInput >= IDLE_MS
    const away = () => document.hidden || idle()
    const show = (next: Presence) => {
      // The same list again must not redraw the top bar.
      const key = JSON.stringify(next)
      if (key !== shown) setPresence(next)
      shown = key
    }
    const wait = () => {
      const base = fails > 0 ? Math.min(MAX_BACKOFF_MS, AWAY_MS * 2 ** (fails - 1)) : away() ? AWAY_MS : ACTIVE_MS
      return base * (1 - JITTER + Math.random() * 2 * JITTER) // 60s + 10% is still under the 75s limit
    }
    const arm = (ms = wait()) => {
      clearTimeout(timer)
      if (!stopped) timer = setTimeout(beat, ms)
    }
    async function beat() {
      if (stopped || sending) return
      if (!navigator.onLine) return arm() // 'online' sends one at once
      sending = true
      lastSent = Date.now()
      try {
        const { users } = await api<{ users: PresenceUser[] }>('POST', '/presence/beat/', { tab, path: websitePath(path.current), active: !away() })
        fails = 0
        if (!stopped) show({ users, mode: 'live' })
        if (!document.hidden && Date.now() - lastBell >= BELL_MS) {
          lastBell = Date.now()
          notices.catchUp()
        }
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          stopped = true
          return show({ users: [], mode: 'offline' })
        }
        fails++
        // An old list would claim people are here who may have gone.
        if (!stopped) show({ users: [], mode: 'reconnecting' })
      } finally {
        sending = false
      }
      arm()
    }
    /** Something changed (page, tab shown, back from idle, network): beat now, but never twice within MIN_GAP_MS. */
    const now = () => {
      if (stopped) return
      const gap = MIN_GAP_MS - (Date.now() - lastSent)
      if (fails === 0) arm(Math.max(0, gap)) // after a failure the backoff stands
    }
    const input = () => {
      const back = idle()
      lastInput = Date.now()
      if (back) now()
    }

    soon.current = now
    void beat()
    document.addEventListener('visibilitychange', now)
    window.addEventListener('online', now)
    for (const name of INPUT) window.addEventListener(name, input, { passive: true })
    return () => {
      stopped = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', now)
      window.removeEventListener('online', now)
      for (const name of INPUT) window.removeEventListener(name, input)
      soon.current = () => {}
      setPresence(START) // another company's people must not stay on screen
    }
  }, [company, notices])

  useEffect(() => {
    path.current = pathname
    soon.current()
  }, [pathname])

  return presence
}
