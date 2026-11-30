// Desktop alerts while the app is open, from what the live socket hears. No push keys or server work;
// once the tab is closed only web push can reach the person.
import { currentSubscription } from '@/api/push'

export const alertsSupported = () => typeof Notification !== 'undefined'

/** Only when the person allowed it and is looking elsewhere; in the app the popup is enough. */
export async function desktopAlert(notice: { id: number; title: string; body: string }) {
  if (!alertsSupported() || Notification.permission !== 'granted') return
  if (!document.hidden && document.hasFocus()) return
  if (await currentSubscription().catch(() => null)) return // web push already shows this one
  try {
    // The tag makes several open tabs replace one alert instead of stacking copies.
    const alert = new Notification(notice.title, { body: notice.body, tag: `n${notice.id}`, icon: '/favicon.svg' })
    // Only brings the app forward: changing page here could throw away a half-filled form.
    alert.onclick = () => {
      window.focus()
      alert.close()
    }
  } catch {
    // Some phone browsers only allow alerts from a service worker.
  }
}
