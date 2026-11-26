import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { isStatus } from '@/api/client'
import { useDeleteSurvey, useForgetSurvey, useSurvey, useSurveyStatus, type Survey, type SurveyDetail as Detail } from '@/api/surveys'
import { labelOf, useMeta, type Meta } from '@/api/tickets'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { CopyField } from '@/components/CopyField'
import { Button } from '@/components/ui/button'
import { BarChart } from '@/components/ui/charts'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { ChevronDownIcon, ChevronLeftIcon, MessageSquareIcon, TrashIcon } from '@/components/ui/icons'
import { Skeleton, SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Stat } from '@/surveys/Stat'
import { answerCount } from '@/surveys/words'
import { StatusBadge } from '@/tickets/badges'
import { showError } from '@/tickets/notices'

const PANEL = cn(glass, 'grid min-w-0 content-start gap-3 p-4 nav:p-5')

function Actions({ survey, meta, back }: { survey: Survey; meta?: Meta; back: string }) {
  const status = useSurveyStatus(survey.id)
  const remove = useDeleteSurvey(survey.id)
  const forget = useForgetSurvey()
  const navigate = useNavigate()
  const [asking, setAsking] = useState(false)
  const confirm = () =>
    remove.mutate(undefined, {
      onError: showError,
      onSuccess: async () => {
        toast.success('Survey deleted.')
        await navigate(back, { replace: true })
        forget(survey.id)
      },
    })
  return (
    <div className="flex flex-wrap items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="bg-card pointer-coarse:h-11" loading={status.isPending} disabled={!meta || status.isPending}
            aria-label={`Status: ${labelOf(meta?.survey_statuses, survey.status)}`}>
            <StatusBadge value={survey.status} options={meta?.survey_statuses} />
            <ChevronDownIcon className="text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {meta?.survey_statuses.filter((o) => o.value !== survey.status).map((o) => (
            <DropdownMenuItem key={o.value} className="pointer-coarse:min-h-11" onSelect={() => status.mutate(o.value, { onError: showError })}>{o.label}</DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive sm:ml-auto pointer-coarse:h-11"
        loading={remove.isPending || remove.isSuccess} aria-label="Delete survey" onClick={() => setAsking(true)}>
        <TrashIcon /> Delete
      </Button>
      <AlertDialog open={asking} onOpenChange={setAsking} destructive title="Delete this survey?"
        description={`${survey.response_count ? `The survey and its ${answerCount(survey.response_count)} are` : 'The survey and any answers it gets are'} deleted for everyone. This cannot be undone.`} confirmLabel="Delete" onConfirm={confirm} />
    </div>
  )
}

function Results({ data }: { data: Detail }) {
  const total = data.survey.response_count
  const spoken = data.distribution.map((d) => `Score ${d.score}: ${answerCount(d.count)}`).join('. ')
  return (
    <>
      <section aria-labelledby="results" className={PANEL}>
        <h2 id="results" className="text-base font-semibold">Results</h2>
        <dl className="flex flex-wrap gap-3">
          <Stat label="Answers" value={total.toLocaleString('en-IN')} />
          {data.average !== null && <Stat label="Average score" value={String(data.average)} />}
          {data.nps !== null && <Stat label="Net promoter score" value={String(data.nps)} hint="-100 to 100" />}
        </dl>
        <div role="img" aria-label={spoken} className="mt-3"><BarChart height={160} className="gap-1 sm:gap-2" data={data.distribution.map((d) => ({ label: String(d.score), value: d.count }))} /></div>
      </section>
      <section aria-labelledby="answers" className={PANEL}>
        <h2 id="answers" className="text-base font-semibold">Answers</h2>
        {total > data.responses.length && <p className="text-sm text-muted-foreground">Showing the newest {data.responses.length} of {total}.</p>}
        {/* Typed by the public: text only, no links. */}
        <ul className="divide-y rounded-lg border bg-card">
          {data.responses.map((a) => (
            <li key={a.id} className="grid gap-1 p-3">
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold tabular-nums">Score {a.score}</span>
                <Badge>{a.score_label}</Badge>
                <span className="text-xs text-muted-foreground">{formatDateTime(a.created_at)}</span>
              </p>
              {a.comment && <p className="text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{a.comment}</p>}
              {(a.contact_name || a.contact_email) && (
                <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{[a.contact_name, a.contact_email].filter(Boolean).join(', ')}</p>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

function Content({ data, back }: { data: Detail; back: string }) {
  const meta = useMeta().data
  const survey = data.survey
  return (
    <>
      <header className="mb-4 grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{survey.name}</h1>
        <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
          <span>{survey.product.name}</span>
          <span>{labelOf(meta?.survey_types, survey.survey_type)}</span>
          <span>Created {formatDateTime(survey.created_at)}{survey.created_by && ` by ${survey.created_by.name}`}</span>
        </p>
        {survey.description && <p className="text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{survey.description}</p>}
        <Actions survey={survey} meta={meta} back={back} />
      </header>
      <div className="grid gap-3">
        <div className={PANEL}>
          {survey.public_url ? (
            <CopyField label="Share link" value={survey.public_url} />
          ) : (
            <p className="text-sm text-muted-foreground">A survey gets a share link when it is active.</p>
          )}
        </div>
        {data.responses.length === 0 ? (
          <EmptyState icon={<MessageSquareIcon />} title="No answers yet" description="Answers show here when customers reply." />
        ) : (
          <Results data={data} />
        )}
      </div>
    </>
  )
}

const Missing = () => <EmptyState icon={<MessageSquareIcon />} title="Survey not found" description="It does not exist, or you do not have access to it." />

function One({ id, back }: { id: number; back: string }) {
  const survey = useSurvey(id)
  if (isStatus(survey.error, 404)) return <Missing />
  if (survey.data) return <Content data={survey.data} back={back} />
  return survey.isError ? (
    <ErrorState title="Could not load this survey" description={survey.error.message}>
      <Button onClick={() => void survey.refetch()}>Try again</Button>
    </ErrorState>
  ) : (
    <div role="status" aria-label="Loading survey" className="grid max-w-3xl gap-4">
      <Skeleton className="h-8 w-2/3" />
      <SkeletonText lines={6} />
    </div>
  )
}

export function SurveyDetail() {
  const { id = '' } = useParams()
  const back = (useLocation().state as { back?: string } | null)?.back ?? '/surveys'
  return (
    <div className="mx-auto max-w-4xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to={back}><ChevronLeftIcon /> Back to surveys</Link></Button>
      {/^\d{1,15}$/.test(id) ? <One key={id} id={Number(id)} back={back} /> : <Missing />}
    </div>
  )
}
