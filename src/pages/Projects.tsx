import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, type FieldValues, type UseFormSetError } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { useProductChange } from '@/api/products'
import { BOARD_FILTER_KEYS, createProject, useBoard, type ProjectCard } from '@/api/projects'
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
import { Field } from '@/components/ui/label'
import { formProblem } from '@/lib/formErrors'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { CrunchLine, ProjectFlags } from '@/projects/parts'

const FIRST = 'first'
const schema = z.object({ name: z.string().trim().min(1, 'This is required.').max(255, 'Use 255 characters or fewer.'), stage: z.string() })

function AddDialog({ stages, onClose }: { stages: { key: string; label: string }[]; onClose: () => void }) {
  const add = useProductChange(createProject)
  const navigate = useNavigate()
  const [problem, setProblem] = useState<string | null>(null)
  const { register, control, handleSubmit, setError, formState: { errors } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { name: '', stage: FIRST } })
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

function Card({ project: p }: { project: ProjectCard }) {
  return (
    <li className="grid gap-1.5 rounded-md border bg-card p-3">
      <Link to={`/products/${p.id}/project`} className="text-sm font-semibold [overflow-wrap:anywhere] hover:underline pointer-coarse:py-2">{p.name}</Link>
      <p className="text-xs text-muted-foreground">{p.lead ? `Lead: ${p.lead.name}` : 'No lead yet'}</p>
      <ProjectFlags project={p} />
      {p.next_crunch && <CrunchLine item={p.next_crunch} more={p.crunch_open - 1} />}
    </li>
  )
}

export function Projects() {
  const { params, change, clear } = useListFilters(BOARD_FILTER_KEYS)
  const board = useBoard(listQuery(params, BOARD_FILTER_KEYS))
  const people = usePeople(null)
  const [adding, setAdding] = useState(false)
  const data = board.data
  const filtered = BOARD_FILTER_KEYS.some((key) => params.get(key))
  const add = data?.can_add ? <Button className="pointer-coarse:h-11" onClick={() => setAdding(true)}><PlusIcon /> New project</Button> : undefined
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
        // A row of columns on a wide screen; on a phone one list, without the empty phases.
        <div role="region" aria-label="Project board" tabIndex={0} aria-busy={board.isPlaceholderData}
          className={cn('grid gap-3 md:flex md:items-start md:overflow-x-auto md:pb-2', board.isPlaceholderData && 'opacity-60')}>
          {data.stages.map((stage) => {
            const cards = data.results.filter((p) => p.stage === stage.key)
            return (
              <section key={stage.key} aria-label={stage.label} className={cn(glass, 'content-start gap-2 p-2 md:grid md:w-60 md:shrink-0', cards.length ? 'grid' : 'hidden')}>
                <h2 className="px-1 text-sm font-semibold">{stage.label} <span className="font-normal text-muted-foreground">{cards.length}</span></h2>
                {cards.length > 0 && <ul className="grid gap-2">{cards.map((p) => <Card key={p.id} project={p} />)}</ul>}
              </section>
            )
          })}
        </div>
      )}
      {adding && data && <AddDialog stages={data.stages} onClose={() => setAdding(false)} />}
    </div>
  )
}
