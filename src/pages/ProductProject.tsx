import { useState } from 'react'
import { useLifecycle, type Lifecycle, type PhaseNode } from '@/api/projects'
import { Button } from '@/components/ui/button'
import { ArrowRightIcon, CheckIcon, CircleDotIcon, CircleIcon } from '@/components/ui/icons'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Loaded, Panel } from '@/profile/Panel'
import { ProductFrame } from '@/products/ProductFrame'
import { CrunchPanel } from '@/projects/Crunch'
import { LogPanel } from '@/projects/Log'
import { MoveDialog } from '@/projects/MoveDialog'
import { PlanPanel } from '@/projects/Plan'
import { days, ProjectFlags } from '@/projects/parts'

const STATE = { done: 'Done', now: 'Now', next: 'To come', off: 'Not used' } as const

function Node({ node }: { node: PhaseNode }) {
  const Icon = node.state === 'done' ? CheckIcon : node.state === 'now' ? CircleDotIcon : CircleIcon
  return (
    <li aria-current={node.state === 'now' ? 'step' : undefined} className={cn('grid grid-cols-[auto_1fr] gap-x-2 rounded-md border bg-card p-3', node.state === 'now' && 'border-primary ring-2 ring-primary/30')}>
      <Icon className={cn('mt-0.5 size-4', node.state === 'done' ? 'text-success' : node.state === 'now' ? 'text-primary' : 'text-muted-foreground')} />
      <div className="min-w-0 text-xs text-muted-foreground">
        <p className="text-sm font-semibold text-foreground">{node.label}</p>
        <p>{STATE[node.state]}{node.state !== 'next' && node.days !== null && `, ${days(node.days)}`}</p>
        {node.since && <p>Since {formatDate(node.since)}</p>}
        {node.planned_end && <p>Planned to end {formatDate(node.planned_end)}</p>}
      </div>
    </li>
  )
}

function Journey({ project }: { project: Lifecycle }) {
  const [moving, setMoving] = useState(false)
  return (
    <Panel id="journey" title={`Now in ${project.stage_label}`}>
      <ProjectFlags project={project} />
      <p className="text-sm [overflow-wrap:anywhere]">{project.lead ? `Lead: ${project.lead.name}` : 'No lead yet'}{project.pod.length > 1 && `. Pod: ${project.pod.map((p) => p.name).join(', ')}`}</p>
      <ol aria-label="Phases" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {project.nodes.filter((n) => n.state !== 'off').map((n) => <Node key={n.key} node={n} />)}
      </ol>
      {project.can_work && <Button className="justify-self-start pointer-coarse:h-11" onClick={() => setMoving(true)}><ArrowRightIcon /> Move to another phase</Button>}
      {moving && project.can_work && <MoveDialog project={project} onClose={() => setMoving(false)} />}
    </Panel>
  )
}

function Project({ id }: { id: number }) {
  const lifecycle = useLifecycle(id)
  return (
    <Loaded query={lifecycle} what="the project">
      {(project) => (
        <div className="grid gap-3">
          <Journey project={project} />
          <div className="grid items-start gap-3 lg:grid-cols-2">
            <LogPanel project={project} />
            <div className="grid gap-3">
              <CrunchPanel id={id} />
              <PlanPanel id={id} phases={project.nodes.map((n) => ({ value: n.key, label: n.label }))} />
            </div>
          </div>
        </div>
      )}
    </Loaded>
  )
}

export function ProductProject() {
  return <ProductFrame>{(product) => <Project id={product.id} />}</ProductFrame>
}
