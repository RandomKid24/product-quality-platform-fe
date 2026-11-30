import { useEffect, useState } from 'react'
import { currentSubscription, pushSupported, startPush, stopPush } from '@/api/push'
import { usePushKey } from '@/api/system'
import { Button } from '@/components/ui/button'
import { BellIcon, BellOffIcon } from '@/components/ui/icons'
import { alertsSupported } from '@/lib/desktopAlert'
import { showError } from '@/tickets/notices'

const BLOCKED = 'Notifications are blocked for this site. Allow them in your browser settings.'

/** For a server without push keys: alerts that work only while the app is open. */
function OpenAppAlerts() {
  const [permission, setPermission] = useState(() => (alertsSupported() ? Notification.permission : null))
  if (!permission) return <p className="text-sm text-muted-foreground">This browser cannot show desktop alerts.</p>
  if (permission === 'denied') return <p className="text-sm text-muted-foreground">{BLOCKED}</p>
  if (permission === 'granted') {
    return <p className="text-sm">Desktop alerts are on while this app is open. To turn them off, block notifications for this site in your browser settings.</p>
  }
  return (
    <div className="grid gap-2">
      <p className="text-sm">Get a desktop alert while this app is open but you are looking at something else. Nothing arrives after you close it.</p>
      <Button variant="outline" className="justify-self-start bg-card pointer-coarse:h-11" onClick={() => void Notification.requestPermission().then(setPermission)}>
        <BellIcon /> Allow desktop alerts
      </Button>
    </div>
  )
}

/** Desktop notifications from this browser: web push, or alerts while the app is open when the server has no keys. */
export function BrowserPush() {
  const key = usePushKey().data?.public_key
  const [on, setOn] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [blocked, setBlocked] = useState(() => pushSupported() && Notification.permission === 'denied')
  useEffect(() => {
    let gone = false
    void currentSubscription().catch(() => null).then((s) => !gone && setOn(!!s))
    return () => { gone = true }
  }, [])
  const run = async () => {
    setBusy(true)
    try {
      if (on) {
        await stopPush()
        setOn(false)
      } else if (await startPush(key!)) setOn(true)
      else setBlocked(Notification.permission === 'denied')
    } catch (error) {
      showError(error as Error)
      setOn(!!(await currentSubscription().catch(() => null)))
    }
    setBusy(false)
  }
  if (key === '') return <OpenAppAlerts />
  const why = !pushSupported() ? 'This browser cannot show push notifications.'
    : blocked && !on ? BLOCKED
    : null
  if (why) return <p className="text-sm text-muted-foreground">{why}</p>
  if (!key || on === null) return <p role="status" className="text-sm text-muted-foreground">Checking this browser…</p>
  return (
    <div className="grid gap-2">
      <p className="text-sm">{on ? 'This browser gets notifications.' : 'This browser does not get notifications yet.'}</p>
      <Button variant="outline" className="justify-self-start bg-card pointer-coarse:h-11" loading={busy} disabled={busy} onClick={() => void run()}>
        {!busy && (on ? <BellOffIcon /> : <BellIcon />)} {on ? 'Turn off on this browser' : 'Turn on for this browser'}
      </Button>
    </div>
  )
}
