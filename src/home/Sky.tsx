import type { CSSProperties } from 'react'

export const SKIES = ['morning', 'day', 'evening', 'night'] as const
export type SkyName = (typeof SKIES)[number]

/** `hour` is India's. Afternoon, evening and night start when the old website starts them: 12, 6 pm and 9 pm. */
export const skyAt = (hour: number): SkyName => (hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 18 ? 'day' : hour >= 18 && hour < 21 ? 'evening' : 'night')

// A picture, so its colours are fixed and do not follow the theme.
const RAINBOW = ['#ff5d73', '#ff9a56', '#ffe27a', '#6ee7a8', '#5cc8ff', '#818cf8', '#c084fc']
// left %, top %, size in px, delay in seconds
const STARS = [[6, 12, 2, 0], [14, 70, 1.5, 1.2], [23, 24, 1, 2.1], [31, 82, 2, 0.6], [39, 10, 1.5, 1.8], [46, 56, 1, 0.3], [52, 20, 2.5, 2.4], [58, 76, 1.5, 0.9], [63, 36, 1, 1.5], [68, 8, 2, 2.7], [73, 62, 1.5, 0.2], [78, 28, 1, 1.1], [83, 80, 2, 1.9], [88, 48, 1.5, 0.7], [94, 16, 1, 2.2], [97, 68, 2, 1.4], [55, 46, 1, 3.1], [90, 32, 2.5, 0.4]] as const
// left %, top %, delay and length of one round in seconds
const SHOOTING = [[58, 6, 0.4, 5], [86, 2, 2.2, 7], [72, 22, 4.1, 6], [97, 30, 5.6, 9]] as const

function Cloud({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 200 90" className={`sky-cloud absolute ${className}`}>
      <path d="M30 82C13 82 4 73 4 63s10-19 25-18c0-18 15-30 33-27C70 6 84 1 99 3c20 2 34 15 37 31 4-2 9-3 14-2 14 1 24 11 24 23 13 1 22 6 22 13 0 9-12 14-30 14Z" fill="currentColor" />
    </svg>
  )
}

/** Sun, clouds, rainbow, stars and shooting stars. Decoration only; it holds still when motion is turned down. */
export function Sky({ name }: { name: SkyName }) {
  const stars = name === 'evening' || name === 'night'
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
      {stars && STARS.map(([x, y, size, delay]) => <span key={`${x}-${y}`} className="sky-star absolute rounded-full bg-white" style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDelay: `${delay}s` }} />)}
      {stars && SHOOTING.map(([x, y, delay, round]) => <span key={`${x}-${y}`} className="sky-shoot absolute" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${delay}s`, animationDuration: `${round}s` } as CSSProperties} />)}
      {name !== 'night' && (
        <svg viewBox="0 0 400 200" className="sky-rainbow absolute right-[4%] -bottom-1 w-[34rem] max-w-[90%]">
          {RAINBOW.map((color, i) => <path key={color} d={`M ${20 + i * 11} 200 A ${180 - i * 11} ${180 - i * 11} 0 0 1 ${380 - i * 11} 200`} fill="none" stroke={color} strokeWidth="11" pathLength="1" />)}
        </svg>
      )}
      <span className={`sky-orb absolute top-6 right-[12%] size-16 rounded-full ${name === 'night' ? 'sky-moon' : 'sky-sun'}`} />
      <Cloud className="top-[12%] right-[34%] w-36 text-white/90 max-sm:hidden" />
      <Cloud className="top-[38%] right-[50%] w-24 text-white/30 [animation-delay:-9s] max-sm:hidden" />
      <Cloud className="-right-6 -bottom-3 w-56 text-white/95 [animation-delay:-4s] max-sm:w-32" />
      <Cloud className="-bottom-1 right-[17%] w-28 text-white/80 [animation-delay:-14s] max-sm:hidden" />
      {/* Darker where the words are, so they stay readable over anything passing behind. */}
      <span className="absolute inset-0 bg-linear-to-r from-slate-950/75 from-35% via-slate-950/35 via-60% to-transparent max-sm:bg-slate-950/55 max-sm:bg-none" />
    </div>
  )
}
