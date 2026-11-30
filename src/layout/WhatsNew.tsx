import { useState } from 'react'
import { useChangelog, type Release } from '@/api/system'
import { Modal } from '@/components/Modal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { PlusIcon, SparkleIcon } from '@/components/ui/icons'
import { formatDate } from '@/lib/format'
import { Loaded } from '@/profile/Panel'
import { ReleaseItem } from './ReleaseItem'

const STEP = 5
const ORDER = ['added', 'changed', 'fixed', 'removed', 'security', 'known-issues']
const place = (slug: string) => (ORDER.indexOf(slug) + 1 || ORDER.length + 1)

const dayOf = (r: Release) => (r.released && r.date ? r.date : '')

/** The releases of one day, as the log lists them: newest first. */
function byDay(releases: Release[]) {
  const days: Release[][] = []
  for (const r of releases) {
    const last = days.at(-1)
    if (last && dayOf(last[0]!) === dayOf(r)) last.push(r)
    else days.push([r])
  }
  return days
}

/**
 * The number each released day shows (the user's choice), counted from the oldest day, which is 1.0.0: a day with
 * something new is the next middle number, any other day the next last number, and a day where the log's first
 * number goes up starts the next first number. Display only; the log keeps its own numbers.
 * Needs the whole log, which is what the server sends.
 */
function dayNumbers(days: Release[][]) {
  const numbers = days.map((day) => day[0]!.tag)
  let at: [number, number, number] | undefined
  let logMajor = 0
  for (let i = days.length - 1; i >= 0; i--) {
    const day = days[i]!
    if (!dayOf(day[0]!)) continue
    const major = Number(day[0]!.tag.split('.')[0])
    if (!at) at = [1, 0, 0]
    else if (major > logMajor) at = [at[0] + 1, 0, 0]
    else if (day.some((r) => r.sections.some((s) => s.slug === 'added'))) at = [at[0], at[1] + 1, 0]
    else at = [at[0], at[1], at[2] + 1]
    logMajor = major
    numbers[i] = at.join('.')
  }
  return numbers
}

/** One list for each kind of change, whichever of the day's releases it came in. */
function mergeSections(releases: Release[]) {
  const found = new Map<string, { label: string; slug: string; items: string[] }>()
  for (const { slug, label, items } of releases.flatMap((r) => r.sections)) {
    const section = found.get(slug)
    if (section) section.items.push(...items)
    else found.set(slug, { slug, label, items: [...items] })
  }
  return [...found.values()].sort((a, b) => place(a.slug) - place(b.slug))
}

function Releases({ releases }: { releases: Release[] }) {
  const [shown, setShown] = useState(STEP)
  const days = byDay(releases)
  const numbers = dayNumbers(days)
  const current = days.findIndex((day) => dayOf(day[0]!))
  return (
    <div className="grid grid-cols-1 gap-4">
      {current >= 0 && <p className="text-sm text-muted-foreground">You are on version {numbers[current]}.</p>}
      {days.slice(0, shown).map((day, i) => {
        const newest = day[0]!
        const date = dayOf(newest) ? formatDate(dayOf(newest)) : 'Not released yet'
        // A day with one release keeps its own title; a merged day is known by its date.
        const one = day.length === 1
        const heading = one ? newest.heading : date
        // A summary with no list under it would otherwise be lost in a merged day.
        const summaries = day.filter((r) => r.summary && (one || r.sections.length === 0))
        return (
          <section key={i} aria-label={`Version ${numbers[i]}: ${heading}`} className="grid grid-cols-1 gap-3 border-b pb-4 [overflow-wrap:anywhere]">
            <div className="grid gap-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <Badge variant="outline" className="font-mono">{numbers[i]}</Badge>
                {newest.name && <span className="font-medium text-foreground">{newest.name}</span>}
                {one && <span>{date}</span>}
              </p>
              <h3 className="text-base font-semibold">{heading}</h3>
              {summaries.map((r, n) => <p key={n} className="text-sm text-muted-foreground"><ReleaseItem html={r.summary} /></p>)}
            </div>
            {mergeSections(day).map((s) => (
              <div key={s.slug} className="grid grid-cols-1 gap-1.5">
                <h4 className="text-sm font-semibold">{s.label}</h4>
                <ul className="list-disc space-y-2 pl-5 text-sm">{s.items.map((item, n) => <li key={n}><ReleaseItem html={item} /></li>)}</ul>
              </div>
            ))}
          </section>
        )
      })}
      {days.length > shown && <Button variant="outline" className="justify-self-start pointer-coarse:h-11" onClick={() => setShown(shown + STEP)}><PlusIcon /> Show older releases</Button>}
    </div>
  )
}

/** The changelog is large, so it is asked for only when this dialog is on screen. */
export function WhatsNew({ onClose }: { onClose: () => void }) {
  const log = useChangelog()
  return (
    <Modal title="What's new" onClose={onClose} className="max-w-3xl">
      <Loaded query={log} what="what is new">
        {(data) => data.releases.length === 0
          ? <EmptyState icon={<SparkleIcon />} title="No releases listed yet" description="New versions and what changed in them show here." />
          : <Releases releases={data.releases} />}
      </Loaded>
    </Modal>
  )
}
