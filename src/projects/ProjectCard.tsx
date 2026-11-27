import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import type { Board, ProjectCard as Project } from '@/api/projects'
import { MoveMenu } from '@/components/MoveMenu'
import { CrunchLine, ProjectFlags } from './parts'

/** The inside of a project's card on the board. "Move to" offers only the phases this project uses. */
export function ProjectCard({ project: p, stages, onMove, refocus, onRefocused }: {
  project: Project; stages: Board['stages']; onMove: (stage: string) => void; refocus: boolean; onRefocused: () => void
}) {
  const menu = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!refocus) return
    menu.current?.focus()
    onRefocused()
  }, [refocus, onRefocused])
  return (
    <>
      <div className="flex items-start gap-2">
        <Link to={`/products/${p.id}/project`} className="min-w-0 flex-1 text-sm font-semibold [overflow-wrap:anywhere] hover:underline pointer-coarse:py-2">{p.name}</Link>
        <MoveMenu ref={menu} name={p.name} current={p.stage} onMove={onMove}
          statuses={stages.filter((s) => p.phases.includes(s.key)).map((s) => ({ value: s.key, label: s.label }))} />
      </div>
      <p className="text-xs text-muted-foreground">{p.lead ? `Lead: ${p.lead.name}` : 'No lead yet'}</p>
      <ProjectFlags project={p} />
      {p.next_crunch && <CrunchLine item={p.next_crunch} more={p.crunch_open - 1} />}
    </>
  )
}
