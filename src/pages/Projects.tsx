import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback, useState } from 'react'
import { useForm, type FieldValues, type UseFormSetError } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { useProductChange } from '@/api/products'
import { BOARD_FILTER_KEYS, createProject, useBoard, type ProjectCard as Project } from '@/api/projects'
import { listQuery, usePeople } from '@/api/tickets'
import { FilterBar } from '@/components/FilterBar'
import { LoadingRows } from '@/components/list'
import { Modal } from '@/components/Modal'
import { SelectField } from '@/components/SelectField'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { KanbanIcon, PlusIcon, XIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { OrderlaneKanban } from '@/components/ui/orderlane-kanban'
import { toast } from '@/components/ui/toast'
import { kanbanGroups, type GroupRule } from '@/lib/kanbanGroups'
import { Field } from '@/components/ui/label'
import { formProblem } from '@/lib/formErrors'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { BoardMove } from '@/projects/BoardMove'
import { ProjectCard } from '@/projects/ProjectCard'

const FIRST = 'first'
const schema = z.object({ name: z.string().trim().min(1, 'This is required.').max(255, 'Use 255 characters or fewer.'), stage: z.string() })

function AddDialog({ stages, stage, onClose }: { stages: { key: string; label: string }[]; stage: string; onClose: () => void }) {
  const add = useProductChange(createProject)
  const navigate = useNavigate()
  const [problem, setProblem] = useState<string | null>(null)
  const { register, control, handleSubmit, setError, formState: { errors } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { name: '', stage } })
  const submit = handleSubmit(async ({ name, stage }) => {
    setProblem(null)
    try {
      const project = await add.mutateAsync({ name, ...(stage === FIRST ? {} : { stage }) })
      void navigate(`/products/${project.id}/project`)
    } catch (error) {
      setProblem(formProblem(error as Error, setError as UseFormSetError<FieldValues>, ['name', 'stage']))
    }
  })
  return (
    <Modal title="New project" description="Only a name is needed. Dates, phases and the team can be set on the project's page." onClose={onClose}>
      <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-4">
        <Field label="Name" error={errors.name?.message}><Input {...register('name')} autoComplete="off" /></Field>
        <SelectField control={control} name="stage" label="Starting phase" error={errors.stage?.message}
          options={[{ value: FIRST, label: 'The first phase' }, ...stages.map((s) => ({ value: s.key, label: s.label }))]} />
        {problem && <Alert variant="danger">{problem}</Alert>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" className="pointer-coarse:h-11" onClick={onClose}><XIcon /> Cancel</Button>
          <Button type="submit" className="pointer-coarse:h-11" loading={add.isPending} disabled={add.isPending}>{!add.isPending && <PlusIcon />} Create project</Button>
        </div>
      </form>
    </Modal>
  )
}

const GROUPS: GroupRule[] = [['Build', ['creation', 'fe', 'be', 'connection']], ['Release', ['deploy', 'testing', 'uat']], ['Running', ['live', 'close']]]
const DOTS: Record<string, string> = { creation: 'bg-muted-foreground', fe: 'bg-info', be: 'bg-info', connection: 'bg-info', deploy: 'bg-purple', testing: 'bg-purple', uat: 'bg-purple', live: 'bg-success', close: 'bg-muted-foreground' }

export function Projects() {
  const { params, change, clear } = useListFilters(BOARD_FILTER_KEYS)
  const board = useBoard(listQuery(params, BOARD_FILTER_KEYS))
  const people = usePeople(null)
  /** The new project's phase, or null while the box is closed. */
  const [adding, setAdding] = useState<string | null>(null)
  const [pending, setPending] = useState<{ project: Project; to: string } | null>(null)
  const [lastMoved, setLastMoved] = useState<number | null>(null)
  const forget = useCallback(() => setLastMoved(null), [])
  const navigate = useNavigate()
  const data = board.data
  const ask = (project: Project, to: string) => {
    if (to === project.stage) return
    const label = data?.stages.find((s) => s.key === to)?.label ?? to
    if (!project.phases.includes(to)) return void toast.error(`${project.name} does not use the ${label} phase.`)
    setPending({ project, to })
  }
  const filtered = BOARD_FILTER_KEYS.some((key) => params.get(key))
  const add = data?.can_add ? <Button className="pointer-coarse:h-11" onClick={() => setAdding(FIRST)}><PlusIcon /> New project</Button> : undefined
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
        <p aria-live="polite" className="text-sm text-muted-foreground">{data && `${data.results.length} ${data.results.length === 1 ? 'project' : 'projects'}`}</p>
        {add && !!(filtered || data?.results.length) && <div className="ml-auto">{add}</div>}
      </div>
      <FilterBar params={params} change={change} clear={clear} search={{ label: 'Search projects', placeholder: 'Search name' }}
        picks={[{ key: 'lead', label: 'Lead', all: 'Any lead', options: [{ value: 'none', label: 'No lead' }, ...(people.data ?? []).map((p) => ({ value: String(p.id), label: p.name }))] }]}
        toggle={[{ key: 'late', label: 'Late only' }, { key: 'crunch', label: 'With open Crunch items' }]} />
      {board.isError ? (
        <ErrorState title="Could not load projects" description={board.error.message}><Button onClick={() => void board.refetch()}>Try again</Button></ErrorState>
      ) : !data || (board.isPlaceholderData && data.results.length === 0) ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading projects" /></div>
      ) : data.results.length === 0 ? (
        <EmptyState icon={<KanbanIcon />} title={filtered ? 'No projects match' : 'No projects yet'}
          description={filtered ? 'Try different filters.' : 'Projects you can open will show here, in the phase they are in.'}
          action={filtered ? <Button variant="outline" onClick={clear}>Clear filters</Button> : add} />
      ) : (
        <OrderlaneKanban
          label="Project board"
          unit={['project', 'projects']}
          emptyText="No projects"
          className={cn(board.isPlaceholderData && 'opacity-60')}
          groups={kanbanGroups(data.stages.map((s) => ({ key: s.key, label: s.label, dot: DOTS[s.key] })), GROUPS)}
          value={Object.fromEntries(data.stages.map((s) => [s.key, data.results.filter((p) => p.stage === s.key)]))}
          onMove={ask}
          onAdd={data.can_add ? (stage) => setAdding(stage) : undefined}
          onCardClick={(project) => void navigate(`/products/${project.id}/project`)}
          renderCard={(project) => (
            <ProjectCard project={project} stages={data.stages} onMove={(stage) => ask(project, stage)}
              refocus={lastMoved === project.id} onRefocused={forget} />
          )}
        />
      )}
      {adding !== null && data && <AddDialog stages={data.stages} stage={adding} onClose={() => setAdding(null)} />}
      {pending && <BoardMove project={pending.project} to={pending.to} onClose={() => { setPending(null); setLastMoved(pending.project.id) }} />}
    </div>
  )
}
