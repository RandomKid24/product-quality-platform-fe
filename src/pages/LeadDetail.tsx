import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { z } from 'zod'
import { isStatus } from '@/api/client'
import { useAddLog, useDeleteLead, useForgetLead, useLead, useLeadAction, type LeadDetail as Detail, type LeadLog } from '@/api/leads'
import { labelOf, useMeta, type Meta, type Option } from '@/api/tickets'
import { SelectField } from '@/components/SelectField'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { ArrowRightIcon, ChevronDownIcon, ChevronLeftIcon, PlusIcon, RocketIcon, TrashIcon, UsersIcon } from '@/components/ui/icons'
import { Input, Textarea } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Skeleton, SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { formatDateTime, formatMoney } from '@/lib/format'
import { applyServerErrors } from '@/lib/formErrors'
import { cn } from '@/lib/utils'
import { MoveDialog, type PendingMove } from '@/leads/MoveDialog'
import { StatusBadge } from '@/tickets/badges'
import { showError } from '@/tickets/notices'

const PANEL = cn(glass, 'grid min-w-0 content-start gap-3 p-4 nav:p-5')

function Actions({ data, meta }: { data: Detail; meta?: Meta }) {
  const lead = data.lead
  const navigate = useNavigate()
  const convert = useLeadAction('convert')
  const promote = useLeadAction('promote')
  const remove = useDeleteLead()
  const forget = useForgetLead()
  const [asking, setAsking] = useState<'convert' | 'delete' | null>(null)
  const [pending, setPending] = useState<PendingMove | null>(null)
  const move = useRef<HTMLButtonElement>(null)
  const movable = !lead.is_submission && !lead.product

  const del = () =>
    remove.mutate(lead.id, {
      onError: showError,
      onSuccess: async () => {
        toast.success('Lead deleted.')
        await navigate('/leads', { replace: true })
        forget(lead.id)
      },
    })

  return (
    <div className="flex flex-wrap items-center gap-2">
      {movable && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button ref={move} variant="outline" size="sm" className="bg-card pointer-coarse:h-11" disabled={!meta}>
              <ArrowRightIcon /> Move to <ChevronDownIcon className="text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>Move to</DropdownMenuLabel>
            {meta?.lead_statuses.filter((s) => s.value !== lead.status).map((s) => (
              <DropdownMenuItem key={s.value} className="pointer-coarse:min-h-11" onSelect={() => setPending({ lead, status: s.value, label: s.label })}>{s.label}</DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {lead.status === 'won' && !lead.product && !lead.is_submission && (
        <Button size="sm" className="pointer-coarse:h-11" loading={convert.isPending} disabled={convert.isPending} onClick={() => setAsking('convert')}>
          <RocketIcon /> Convert to project
        </Button>
      )}
      {lead.is_submission && (
        <Button size="sm" className="pointer-coarse:h-11" loading={promote.isPending} disabled={promote.isPending}
          onClick={() => promote.mutate(lead.id, { onError: showError, onSuccess: () => toast.success('It is now on the board.') })}>
          <ArrowRightIcon /> Make it a lead
        </Button>
      )}
      <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive sm:ml-auto pointer-coarse:h-11"
        aria-label="Delete lead" loading={remove.isPending || remove.isSuccess} onClick={() => setAsking('delete')}>
        <TrashIcon /> Delete
      </Button>
      <AlertDialog open={asking === 'convert'} onOpenChange={(open) => !open && setAsking(null)} title="Convert to a project?"
        description="A new project is made from this lead. This can be done once, and the lead cannot be moved after it." confirmLabel="Convert"
        onConfirm={() => convert.mutate(lead.id, { onError: showError, onSuccess: () => toast.success('Project created.') })} />
      <AlertDialog open={asking === 'delete'} onOpenChange={(open) => !open && setAsking(null)} destructive title="Delete this lead?"
        description={`The lead and its activity are deleted for everyone. ${lead.product ? 'The project made from it stays. ' : ''}This cannot be undone.`} confirmLabel="Delete" onConfirm={del} />
      <MoveDialog move={pending} onClose={() => setPending(null)} returnFocus={() => move.current?.focus()} />
    </div>
  )
}

const logSchema = z
  .object({ kind: z.string(), title: z.string().trim().max(200, 'Use at most 200 characters.'), text: z.string().trim().max(2000, 'Use at most 2000 characters.') })
  .refine((v) => v.title || v.text, { path: ['text'], message: 'Write a title or some details first.' })

function AddLog({ id, kinds }: { id: number; kinds: Option[] }) {
  const add = useAddLog(id)
  const { register, control, handleSubmit, reset, setError, formState: { errors } } = useForm<z.infer<typeof logSchema>>({
    resolver: zodResolver(logSchema),
    defaultValues: { kind: kinds[0]?.value ?? 'note', title: '', text: '' },
  })
  const submit = handleSubmit(async (values) => {
    try {
      await add.mutateAsync(values)
      reset({ kind: values.kind, title: '', text: '' })
      toast.success('Added to the activity.')
    } catch (error) {
      if (!applyServerErrors(error as Error, setError, ['kind', 'title', 'text'])) showError(error as Error)
    }
  })
  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-3 rounded-lg border bg-card p-3">
      <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
        <SelectField control={control} name="kind" label="Kind" options={kinds} error={errors.kind?.message} />
        <Field label="Title" error={errors.title?.message}><Input {...register('title')} autoComplete="off" /></Field>
      </div>
      <Field label="Details" error={errors.text?.message}><Textarea {...register('text')} className="min-h-20" /></Field>
      <div><Button type="submit" size="sm" className="pointer-coarse:h-11" loading={add.isPending} disabled={add.isPending}>{!add.isPending && <PlusIcon />} Add to activity</Button></div>
    </form>
  )
}

function Entry({ log, meta, kinds }: { log: LeadLog; meta?: Meta; kinds: Option[] }) {
  const stage = (value: string) => labelOf(meta?.lead_statuses, value)
  const heading = log.kind === 'status' ? `Moved from ${stage(log.from_status)} to ${stage(log.to_status)}` : log.title
  const kind = log.kind === 'status' ? 'Stage' : log.kind === 'converted' ? 'Project' : labelOf(kinds, log.kind)
  return (
    <li className="grid gap-1 py-3">
      <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge>{kind}</Badge>
        <span>{formatDateTime(log.created_at)}{log.author && ` by ${log.author.name}`}</span>
      </p>
      {heading && <p className="text-sm font-medium [overflow-wrap:anywhere]">{heading}</p>}
      {log.amount && <p className="text-sm tabular-nums">{formatMoney(log.amount)}</p>}
      {log.text && <p className="text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{log.text}</p>}
    </li>
  )
}

function Content({ data }: { data: Detail }) {
  const meta = useMeta().data
  const lead = data.lead
  // Everything here may have been typed by a stranger: plain text, no links.
  const facts: [string, string][] = ([
    ['Company', lead.company_name], ['Industry', lead.industry], ['Email', lead.email], ['Phone', lead.phone], ['Need', lead.need],
    ['Quoted', lead.quoted_amount ? formatMoney(lead.quoted_amount) : ''], ['Won for', lead.won_amount ? formatMoney(lead.won_amount) : ''],
    ['Project', lead.product?.name ?? ''],
  ] as [string, string][]).filter(([, value]) => value)
  return (
    <>
      <header className="mb-4 grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{lead.full_name}</h1>
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {lead.is_submission ? <Badge>Form submission</Badge> : <StatusBadge value={lead.status} options={meta?.lead_statuses} />}
          <span>Added {formatDateTime(lead.created_at)}</span>
        </p>
        <Actions data={data} meta={meta} />
        {lead.is_submission && <p className="text-sm text-muted-foreground">This came from your website form. Make it a lead to put it on the board.</p>}
      </header>
      <div className="grid gap-3">
        <section aria-labelledby="about" className={PANEL}>
          <h2 id="about" className="text-base font-semibold">About this lead</h2>
          {facts.length > 0 && (
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {facts.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="text-sm [overflow-wrap:anywhere]">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {lead.details && <p className="rounded-lg border bg-card p-3 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{lead.details}</p>}
        </section>
        <section aria-labelledby="activity" className={PANEL}>
          <h2 id="activity" className="text-base font-semibold">Activity</h2>
          {!lead.is_submission && <AddLog key={lead.id} id={lead.id} kinds={data.log_kinds} />}
          {data.logs.length === 0 ? <p className="text-sm text-muted-foreground">Nothing has happened yet.</p> : (
            <ul className="divide-y">{data.logs.map((log) => <Entry key={log.id} log={log} meta={meta} kinds={data.log_kinds} />)}</ul>
          )}
        </section>
      </div>
    </>
  )
}

const Missing = () => <EmptyState icon={<UsersIcon />} title="Lead not found" description="It does not exist, or it was deleted." />

function One({ id }: { id: number }) {
  const lead = useLead(id)
  if (isStatus(lead.error, 404)) return <Missing />
  if (lead.data) return <Content data={lead.data} />
  return lead.isError ? (
    <ErrorState title="Could not load this lead" description={lead.error.message}>
      <Button onClick={() => void lead.refetch()}>Try again</Button>
    </ErrorState>
  ) : (
    <div role="status" aria-label="Loading lead" className="grid max-w-3xl gap-4"><Skeleton className="h-8 w-2/3" /><SkeletonText lines={6} /></div>
  )
}

export function LeadDetail() {
  const { id = '' } = useParams()
  return (
    <div className="mx-auto max-w-4xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to="/leads"><ChevronLeftIcon /> Back to leads</Link></Button>
      {/^\d{1,15}$/.test(id) ? <One key={id} id={Number(id)} /> : <Missing />}
    </div>
  )
}
