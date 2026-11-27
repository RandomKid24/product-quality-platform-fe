import { useState } from 'react'
import { Link } from 'react-router'
import type { HomeData } from '@/api/home'
import { useSession } from '@/api/session'
import { Button } from '@/components/ui/button'
import { CalendarPlusIcon, ClipboardListIcon, CoffeeIcon, FlameIcon, MoonIcon, PlusIcon, SparkleIcon, SunIcon } from '@/components/ui/icons'
import { periodAt, type Period } from './period'
import { Sky } from './Sky'
import { TypingLine } from './TypingLine'
import './hero.css'

const GREETINGS: Record<Period, [string, typeof SunIcon]> = {
  morning: ['Good morning', SunIcon],
  afternoon: ['Good afternoon', CoffeeIcon],
  evening: ['Good evening', FlameIcon],
  night: ['Working late', MoonIcon],
}
const day = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
const NO_LINES: string[] = []

/** The top of the home page: a sky that follows the clock, and what people most often come to do. */
export function Hero({ greetings, milestones = NO_LINES }: { greetings?: HomeData['greetings']; milestones?: string[] }) {
  const user = useSession().data
  // Read once, when the page opens.
  const [now] = useState(() => new Date())
  const period = periodAt(now.getHours())
  const [hello, Icon] = GREETINGS[period]
  const white = 'bg-white text-slate-900 hover:bg-white/90 pointer-coarse:h-11'
  return (
    <header className={`hm-hero is-${period}`}>
      <Sky />
      <div className="hm-hero-main">
        <p className="hm-hero-date">{day.format(now)}{user?.company && ` · ${user.company.name}`}</p>
        <h1>
          <span className="hm-hero-badge" aria-hidden="true"><Icon /></span>
          <span>{hello}{user && `, ${user.user.name.split(' ')[0]}`}</span>
        </h1>
        <TypingLine lines={greetings?.[period] ?? NO_LINES} />
        {milestones.length > 0 && (
          <ul aria-label="This week’s milestones" className="hm-mile">
            {milestones.map((line, i) => <li key={i}><SparkleIcon />{line}</li>)}
          </ul>
        )}
      </div>
      <div className="hm-hero-actions flex flex-wrap gap-2 [--ring:#fff]">
        <Button asChild className={white}><Link to="/dsr"><ClipboardListIcon /> Log DSR</Link></Button>
        <Button asChild className={white}><Link to="/leave"><CalendarPlusIcon /> Request leave</Link></Button>
        <Button asChild className="pointer-coarse:h-11"><Link to="/tickets/new"><PlusIcon /> New ticket</Link></Button>
      </div>
    </header>
  )
}
