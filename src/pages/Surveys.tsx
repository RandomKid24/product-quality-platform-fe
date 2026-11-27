import { Link } from 'react-router'
import { SURVEY_FILTER_KEYS, SURVEY_PARAMS, useSurveys, type Survey } from '@/api/surveys'
import { labelOf, listQuery, useMeta, type Meta, type Option } from '@/api/tickets'
import { FilterBar } from '@/components/FilterBar'
import { ListPager, LoadingRows } from '@/components/list'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { MessageSquareIcon, PlusIcon } from '@/components/ui/icons'
import { formatDate } from '@/lib/format'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { answerCount } from '@/surveys/words'
import { StatusBadge } from '@/tickets/badges'

const SORTS: Option[] = [
  { value: '-created', label: 'Newest first' },
  { value: 'created', label: 'Oldest first' },
  { value: 'name', label: 'Name, A to Z' },
  { value: '-name', label: 'Name, Z to A' },
  { value: '-responses', label: 'Most answers' },
  { value: 'responses', label: 'Fewest answers' },
]

function Row({ survey, meta, back }: { survey: Survey; meta?: Meta; back: string }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
      <div className="min-w-0 flex-1 basis-64">
        <Link to={`/surveys/${survey.id}`} state={{ back }} className="text-sm font-medium [overflow-wrap:anywhere] hover:underline pointer-coarse:inline-block pointer-coarse:py-2">{survey.name}</Link>
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          <span>{survey.product.name}</span>
          <span>{labelOf(meta?.survey_types, survey.survey_type)}</span>
          <span>Created {formatDate(survey.created_at)}</span>
        </p>
      </div>
      <p className="text-sm tabular-nums">{answerCount(survey.response_count)}</p>
      <StatusBadge value={survey.status} options={meta?.survey_statuses} />
    </li>
  )
}

export const Surveys = () => <SurveyList />

/** All surveys, or one product's on its tab (the product's name is the heading there). */
export function SurveyList({ product }: { product?: number }) {
  const { params, change, clear } = useListFilters(SURVEY_FILTER_KEYS)
  const shown = listQuery(params, SURVEY_PARAMS)
  const query = product === undefined ? shown : `?product=${product}${shown && `&${shown.slice(1)}`}`
  const Title = product === undefined ? 'h1' : 'h2'
  const surveys = useSurveys(query)
  const meta = useMeta().data
  const filtered = SURVEY_FILTER_KEYS.some((key) => params.get(key))
  const data = surveys.data
  const add = <Button asChild><Link to="/surveys/new"><PlusIcon /> New survey</Link></Button>

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <Title className={product === undefined ? 'text-2xl font-semibold tracking-tight' : 'text-lg font-semibold'}>Surveys</Title>
        <p aria-live="polite" className="text-sm text-muted-foreground">{data && `${data.count} ${data.count === 1 ? 'survey' : 'surveys'}`}</p>
        <div className="ml-auto">{add}</div>
      </div>
      <FilterBar
        params={params}
        change={change}
        clear={clear}
        search={{ label: 'Search surveys', placeholder: 'Search name' }}
        picks={[
          { key: 'status', label: 'Status', all: 'All statuses', options: meta?.survey_statuses ?? [] },
          { key: 'type', label: 'Type', all: 'All types', options: meta?.survey_types ?? [] },
        ]}
        sorts={SORTS}
        defaultSort="-created"
      />
      {surveys.isError ? (
        <ErrorState title="Could not load surveys" description={surveys.error.message}>
          <Button onClick={() => void surveys.refetch()}>Try again</Button>
        </ErrorState>
      ) : !data || (surveys.isPlaceholderData && data.results.length === 0) ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading surveys" /></div>
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={<MessageSquareIcon />}
          title={filtered ? 'No surveys match' : 'No surveys yet'}
          description={filtered ? 'Try a different search or remove a filter.' : 'Make a survey to hear from your customers.'}
          action={filtered ? <Button variant="outline" onClick={clear}>Clear filters</Button> : add}
        />
      ) : (
        <>
          <ul aria-busy={surveys.isPlaceholderData} className={cn(glass, 'divide-y overflow-hidden transition-opacity', surveys.isPlaceholderData && 'opacity-60')}>
            {data.results.map((survey) => <Row key={survey.id} survey={survey} meta={meta} back={product === undefined ? `/surveys${query}` : `/products/${product}/surveys${shown}`} />)}
          </ul>
          <ListPager params={params} change={change} data={data} noun="Surveys" />
        </>
      )}
    </>
  )
}
