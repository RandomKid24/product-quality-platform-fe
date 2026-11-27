import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import type { HomeData } from '@/api/home'
import { useSession } from '@/api/session'
import { Button } from '@/components/ui/button'
import { CalendarPlusIcon, ClipboardListIcon, PlusIcon, SparkleIcon } from '@/components/ui/icons'
import { Sky, SKIES, skyAt, type SkyName } from './Sky'

const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long' })
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23' })

/** The greeting and the server's name for each sky's time of day. The words are the old website's. */
const WORDS: Record<SkyName, [string, keyof HomeData['greetings']]> = {
  morning: ['Good morning', 'morning'],
  day: ['Good afternoon', 'afternoon'],
  evening: ['Good evening', 'evening'],
  night: ['Working late', 'night'],
}

/** The top of the home page: a sky that follows the time in the office, and what people most often come to do. */
export function Hero({ lines }: { lines?: HomeData['greetings'] }) {
  const user = useSession().data
  const now = new Date()
  const real = skyAt(Number(clock.format(now)))
  // Only for looking: the greeting keeps to the real time, and nothing is saved.
  const [picked, setPicked] = useState<SkyName>()
  const sky = picked ?? real
  const [hello, period] = WORDS[real]
  // One line, chosen once, so it does not change while the page is open.
  const [roll] = useState(Math.random)
  const choices = lines?.[period] ?? []
  const line = choices[Math.floor(roll * choices.length)]
  const white = 'bg-white text-slate-900 hover:bg-white/90 pointer-coarse:h-11'
  return (
    <header className="sky relative isolate overflow-hidden rounded-2xl p-5 text-white shadow-sm nav:p-8" data-sky={sky} style={{ '--ring': '#ffffff' } as CSSProperties}>
      <Sky name={sky} />
      <div className="relative grid max-w-xl gap-2 [text-shadow:0_1px_8px_rgb(2_6_23/0.55)]">
        <p className="text-xs font-semibold tracking-wider text-white/90 uppercase [overflow-wrap:anywhere]">{day.format(now)}{user?.company && ` · ${user.company.name}`}</p>
        <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere] nav:text-3xl">{hello}{user && `, ${user.user.name.split(' ')[0]}`}</h1>
        <p className="min-h-5 text-sm text-white/90 [overflow-wrap:anywhere] nav:min-h-6 nav:text-base">{line}</p>
        <div className="mt-2 flex flex-wrap gap-2 [text-shadow:none]">
          <Button asChild className={white}><Link to="/dsr"><ClipboardListIcon /> Log DSR</Link></Button>
          <Button asChild className={white}><Link to="/leave"><CalendarPlusIcon /> Request leave</Link></Button>
          <Button asChild className="pointer-coarse:h-11"><Link to="/tickets/new"><PlusIcon /> New ticket</Link></Button>
        </div>
      </div>
      <Button variant="ghost" size="icon-sm" aria-label={`Change the sky, now ${sky}`} title="Change the sky" onClick={() => setPicked(SKIES[(SKIES.indexOf(sky) + 1) % SKIES.length])}
        className="absolute top-3 right-3 bg-slate-950/30 text-white hover:bg-slate-950/50 hover:text-white pointer-coarse:size-11">
        <SparkleIcon />
      </Button>
    </header>
  )
}
