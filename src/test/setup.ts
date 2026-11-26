import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { toast } from '@/components/ui/toast'

let toasts = 0
afterEach(() => {
  cleanup()
  // Toasts live outside React, so they would carry into the next test. Ids only count up.
  toasts += 50
  for (let id = 1; id <= toasts; id++) toast.dismiss(id)
  vi.unstubAllGlobals()
})
