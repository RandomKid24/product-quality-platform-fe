import { useState } from 'react'
import { useChangelog, type Release } from '@/api/system'
import { Modal } from '@/components/Modal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { CheckIcon, ListIcon, PlusIcon, RefreshIcon, ShieldCheckIcon, SparkleIcon, TrashIcon, TriangleAlertIcon } from '@/components/ui/icons'
import { formatDate } from '@/lib/format'
import { Loaded } from '@/profile/Panel'
import { ReleaseItem } from './ReleaseItem'

const STEP = 5
const ICONS: Record<string, typeof ListIcon> = { added: SparkleIcon, changed: RefreshIcon, fixed: CheckIcon, removed: TrashIcon, security: ShieldCheckIcon, 'known-issues': TriangleAlertIcon }

/** One button for each kind of section in the log, named as the newest release names it. */
function kinds(releases: Release[]) {
  const found = new Map<string, string>()
  for (const r of releases) for (const s of r.sections) if (!found.has(s.slug)) found.set(s.slug, s.label)
  return [...found]
}

function Releases({ releases }: { releases: Release[] }) {
  const [kind, setKind] = useState('')
  const [shown, setShown] = useState(STEP)
  const matching = kind ? releases.filter((r) => r.sections.some((s) => s.slug === kind)) : releases
  const pick = (slug: string) => { setKind(slug); setShown(STEP) }
  return (
    <div className="grid grid-cols-1 gap-4">
      <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
        {[['', 'All'] as const, ...kinds(releases)].map(([slug, label]) => {
          const Icon = ICONS[slug] ?? ListIcon
          return (
            <Button key={slug} size="sm" variant="outline" aria-pressed={kind === slug} onClick={() => pick(slug)}
              className="aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground pointer-coarse:h-11">
              <Icon /> {label}
            </Button>
          )
        })}
      </div>
      {matching.slice(0, shown).map((r, i) => (
        // Tags and dates can repeat, so a release is known by its place in the list.
        <section key={`${kind}-${i}`} aria-label={`Version ${r.tag}: ${r.heading}`} className="grid grid-cols-1 gap-3 border-b pb-4 [overflow-wrap:anywhere]">
          <div className="grid gap-1">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <Badge variant="outline" className="font-mono">{r.tag}</Badge>
              {r.name && <span className="font-medium text-foreground">{r.name}</span>}
              <span>{r.released && r.date ? formatDate(r.date) : 'Not released yet'}</span>
            </p>
            <h3 className="text-base font-semibold">{r.heading}</h3>
            {r.summary && <p className="text-sm text-muted-foreground"><ReleaseItem html={r.summary} /></p>}
          </div>
          {r.sections.filter((s) => !kind || s.slug === kind).map((s) => (
            <div key={s.name} className="grid grid-cols-1 gap-1.5">
              <h4 className="text-sm font-semibold">{s.label}</h4>
              <ul className="list-disc space-y-2 pl-5 text-sm">{s.items.map((item, n) => <li key={n}><ReleaseItem html={item} /></li>)}</ul>
            </div>
          ))}
        </section>
      ))}
      {matching.length > shown && <Button variant="outline" className="justify-self-start pointer-coarse:h-11" onClick={() => setShown(shown + STEP)}><PlusIcon /> Show older releases</Button>}
    </div>
  )
}

/** The changelog is large, so it is asked for only when this dialog is on screen. */
export function WhatsNew({ onClose }: { onClose: () => void }) {
  const log = useChangelog()
  return (
    <Modal title="What's new" description={log.data ? `You are on version ${log.data.version}${log.data.name ? `, ${log.data.name}` : ''}.` : undefined} onClose={onClose}>
      <Loaded query={log} what="what is new">
        {(data) => data.releases.length === 0
          ? <EmptyState icon={<SparkleIcon />} title="No releases listed yet" description="New versions and what changed in them show here." />
          : <Releases releases={data.releases} />}
      </Loaded>
    </Modal>
  )
}
