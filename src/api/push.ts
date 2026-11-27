// This browser's push subscription. The worker in public/sw.js only shows notifications; it caches nothing.
import { subscribePush, unsubscribePush } from './system'

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

export async function currentSubscription() {
  if (!pushSupported()) return null
  const registration = await navigator.serviceWorker.getRegistration()
  return (await registration?.pushManager.getSubscription()) ?? null
}

const bytes = (base64url: string) =>
  Uint8Array.from(atob(base64url.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))

/** Returns false when the person did not allow notifications. */
export async function startPush(publicKey: string) {
  if ((await Notification.requestPermission()) !== 'granted') return false
  await navigator.serviceWorker.register('/sw.js')
  const registration = await navigator.serviceWorker.ready
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(publicKey) })
  try {
    await subscribePush(subscription.toJSON())
  } catch (error) {
    await subscription.unsubscribe() // the server does not know it, so do not show it as on
    throw error
  }
  return true
}

export async function stopPush() {
  const subscription = await currentSubscription()
  if (!subscription) return
  try {
    await unsubscribePush(subscription.endpoint)
  } finally {
    await subscription.unsubscribe() // off in the browser even if the server could not be told
  }
}
