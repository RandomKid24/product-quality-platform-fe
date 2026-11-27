import { useEffect, useState } from 'react'

const TYPE_MS = 55
const HOLD_MS = 6500
const FADE_MS = 600
const GAP_MS = 350

/**
 * One line after another: typed out, held, faded away (never backspaced), starting at a random one.
 * With reduced motion it shows one whole line and stays. Screen readers get the whole line, not each letter.
 */
export function TypingLine({ lines }: { lines: string[] }) {
  const [roll] = useState(Math.random)
  const [still] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const [shown, setShown] = useState({ line: '', letters: 0, fading: false })

  useEffect(() => {
    const choices = lines.filter(Boolean)
    if (choices.length === 0) return setShown({ line: '', letters: 0, fading: false })
    let index = Math.floor(roll * choices.length)
    if (still) return setShown({ line: choices[index]!, letters: choices[index]!.length, fading: false })
    let timer: number
    const later = (run: () => void, ms: number) => { timer = window.setTimeout(run, ms) }
    const type = (letters: number) => {
      const line = choices[index]!
      setShown({ line, letters, fading: false })
      if (letters < line.length) return later(() => type(letters + 1), TYPE_MS)
      later(() => {
        setShown({ line, letters, fading: true })
        later(() => {
          setShown({ line: '', letters: 0, fading: false })
          later(() => { index = (index + 1) % choices.length; type(1) }, GAP_MS)
        }, FADE_MS)
      }, HOLD_MS)
    }
    type(0)
    return () => window.clearTimeout(timer) // one timer is waiting at any moment
  }, [lines, roll, still])

  return (
    <p className={shown.fading ? 'hm-hero-line is-fading' : 'hm-hero-line'}>
      <span className="sr-only">{shown.line}</span>
      {shown.line && <span aria-hidden="true">{shown.line.slice(0, shown.letters)}<i className="hm-caret" /></span>}
    </p>
  )
}
