export type Period = 'morning' | 'afternoon' | 'evening' | 'night'

/** The old website's cut-offs, by the hour on this computer's clock. */
export const periodAt = (hour: number): Period => (hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : hour < 21 ? 'evening' : 'night')
