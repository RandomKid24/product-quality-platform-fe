import { useState } from 'react'
import { useChangelog } from '@/api/system'
import { Modal } from '@/components/Modal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PlusIcon } from '@/components/ui/icons'
import { formatDate } from '@/lib/format'
import { Loaded } from '@/profile/Panel'
import { ReleaseItem } from './ReleaseItem'

const STEP = 5

export function WhatsNew({ onClose }: { onClose: () => void }) {
  const log = useChangelog()
  const [shown, setShown] = useState(STEP)
  return (
    <Modal title="What's new" description={log.data ? `You are on version ${log.data.version}${log.data.name ? `, ${log.data.name}` : ''}.` : undefined} onClose={onClose}>
      <Loaded query={log} what="what is new">
        {(data) => data.releases.length === 0 ? <p className="text-sm text-muted-foreground">No releases listed yet.</p> : (
          <div className="grid gap-4">
            {data.releases.slice(0, shown).map((r) => (
              <section key={r.tag} aria-label={`Version ${r.tag}`} className="grid gap-2 border-b pb-4 [overflow-wrap:anywhere]">
                <h3 className="text-sm font-semibold">{r.tag}{r.name && ` ${r.name}`}{r.title && `: ${r.title}`}</h3>
                <p className="text-xs text-muted-foreground">{r.released && r.date ? formatDate(r.date) : 'Not released yet'}</p>
                {r.summary && <p className="text-sm text-muted-foreground">{r.summary}</p>}
                {r.sections.map((s) => (
                  <div key={s.slug} className="grid gap-1">
                    <Badge variant="outline" className="justify-self-start">{s.label}</Badge>
                    <ul className="list-disc space-y-1 pl-5 text-sm">{s.items.map((item, i) => <li key={i}><ReleaseItem html={item} /></li>)}</ul>
                  </div>
                ))}
              </section>
            ))}
            {data.releases.length > shown && <Button variant="outline" className="justify-self-start pointer-coarse:h-11" onClick={() => setShown(shown + STEP)}><PlusIcon /> Show older releases</Button>}
          </div>
        )}
      </Loaded>
    </Modal>
  )
}
