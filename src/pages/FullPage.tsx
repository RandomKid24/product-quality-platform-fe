import type { ReactNode } from 'react'

/** A centred screen with no app shell around it. */
export function FullPage({ children }: { children: ReactNode }) {
  return <main className="grid min-h-dvh place-items-center p-4">{children}</main>
}
