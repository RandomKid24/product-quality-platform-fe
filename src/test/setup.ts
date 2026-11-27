import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { toast } from '@/components/ui/toast'

// jsdom has no ResizeObserver; Radix's checkbox needs one inside a form.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

let toasts = 0
afterEach(() => {
  cleanup()
  // Toasts live outside React, so they would carry into the next test. Ids only count up.
  toasts += 50
  for (let id = 1; id <= toasts; id++) toast.dismiss(id)
  vi.unstubAllGlobals()
})

// jsdom has no layout, so no scrolling. befui's select calls this when it opens.
Element.prototype.scrollIntoView ??= () => {}

// A socket that never connects or closes, so tests of other screens send no presence beats.
Object.assign(globalThis, {
  WebSocket: class {
    static OPEN = 1
    readyState = 0
    send() {}
    close() {}
  },
})
