import { useSyncExternalStore } from 'react'

type InstallPrompt = Event & { prompt: () => Promise<void> }

// The browser offers install once, often before sign-in, so it is caught as soon as the app loads.
let saved: InstallPrompt | null = null
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    saved = e as InstallPrompt
    tell()
  })
  window.addEventListener('appinstalled', () => {
    saved = null
    tell()
  })
}

/** A function that opens the browser's install box, or null when the browser is not offering install right now. */
export function useInstallPrompt(): (() => void) | null {
  const prompt = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    () => saved,
  )
  if (!prompt) return null
  return () => {
    saved = null // a prompt can be used once
    tell()
    void prompt.prompt()
  }
}

/** True when the app already runs as an installed app, so there is nothing to install. */
export const isInstalled = () =>
  typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true)
