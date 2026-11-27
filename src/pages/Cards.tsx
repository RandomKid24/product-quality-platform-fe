import { Link, useLocation, useParams } from 'react-router'
import { isStatus } from '@/api/client'
import { CARD_FILTER_KEYS, CARD_PARAMS, cardExportUrl, useCard, useCards, type Card, type CardList } from '@/api/platform'
import { listQuery, type Option } from '@/api/tickets'
import { DateBox } from '@/components/DateBox'
import { FilterBar, Search } from '@/components/FilterBar'
import { ListPager, LoadingRows } from '@/components/list'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DescriptionList } from '@/components/ui/description-list'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { ChevronLeftIcon, IdCardIcon, UsersIcon } from '@/components/ui/icons'
import { KpiStrip } from '@/components/ui/kpi-strip'
import { SkeletonText } from '@/components/ui/skeleton'
import { formatDate, formatDateTime } from '@/lib/format'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { AppUsersHeader, ExportButton } from '@/platform/parts'

// Every request for this data is written to an access log: nothing here is loaded before the person asks for it.

const SORTS: Option[] = [
  { value: '-updated', label: 'Changed, newest first' },
  { value: 'updated', label: 'Changed, oldest first' },
  { value: 'name', label: 'Name, A to Z' },
  { value: '-name', label: 'Name, Z to A' },
  { value: 'company', label: 'Company, A to Z' },
  { value: '-company', label: 'Company, Z to A' },
  { value: 'owner', label: 'Owner, A to Z' },
  { value: '-owner', label: 'Owner, Z to A' },
]
const ownerName = (card: Card) => (card.owner ? card.owner.name || card.owner.email : 'No owner')
const Merged = ({ card }: { card: Card }) => (card.scan_count > 1 ? <Badge variant="info">Merged</Badge> : null)
const NAME_LINK = 'font-semibold [overflow-wrap:anywhere] hover:underline pointer-coarse:inline-block pointer-coarse:py-2'

const LoggedNote = () => <p className="mb-4 text-sm text-muted-foreground">These are other people’s contacts. Opening, searching and exporting them is recorded in an access log.</p>

function People({ data, query }: { data: CardList; query: string }) {
  return (
    <ul aria-label="People with cards" className={cn(glass, 'divide-y overflow-hidden')}>
      {data.users.map((u) => (
        <li key={u.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
          <span aria-hidden><Avatar name={u.name || u.email} size="md" /></span>
          <div className="min-w-0 flex-1 basis-48">
            <p className="text-sm"><Link to={`/app-users/cards?view=cards&user=${u.id}`} state={{ from: query }} className={NAME_LINK}>{u.name || u.email}</Link></p>
            <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground [overflow-wrap:anywhere]">
              {u.name && <span>{u.email}</span>}
              <span>Last backup {formatDate(u.last_backup)}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!u.cloud_backup_enabled && <Badge variant="outline">Backup off</Badge>}
            <Badge variant="info">{u.card_count} {u.card_count === 1 ? 'card' : 'cards'}</Badge>
          </div>
        </li>
      ))}
    </ul>
  )
}

function CardRows({ data, query }: { data: CardList; query: string }) {
  return (
    <ul aria-label="Saved cards" className={cn(glass, 'divide-y overflow-hidden')}>
      {data.cards.map((c) => (
        <li key={c.id} className="flex flex-wrap items-start gap-x-3 gap-y-2 p-4">
          <span aria-hidden><Avatar name={c.name || '?'} size="md" /></span>
          <div className="min-w-0 flex-1 basis-48">
            <p className="text-sm"><Link to={`/app-users/cards/${c.id}`} state={{ from: query }} className={NAME_LINK}>{c.name || 'No name'}</Link></p>
            <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{[c.designation, c.company].filter(Boolean).join(' · ')}</p>
            <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground [overflow-wrap:anywhere]">
              {[...c.phones, ...c.emails].map((value, i) => <span key={i}>{value}</span>)}
            </p>
            <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground [overflow-wrap:anywhere]">
              <span>Saved by {ownerName(c)}</span>
              {c.exhibition_name && <span>{c.exhibition_name}</span>}
              <span>Changed {formatDate(c.updated_at)}</span>
            </p>
          </div>
          <Merged card={c} />
        </li>
      ))}
    </ul>
  )
}

export function Cards() {
  const { params, change, clear } = useListFilters(CARD_FILTER_KEYS)
  const query = listQuery(params, CARD_PARAMS)
  const cards = useCards(query)
  const data = cards.data
  // The server decides: any filter shows cards, even without view=cards.
  const view = data?.view ?? (params.get('view') === 'cards' ? 'cards' : 'users')
  const filtered = CARD_FILTER_KEYS.some((key) => params.get(key))
  const showView = (next: 'users' | 'cards') =>
    // A search for cards does not fit people, nor the other way round, so it starts empty.
    change({ view: next === 'cards' ? 'cards' : '', q: '', user: '', exhibition: '', from: '', to: '', multi: '', sort: '' })
  const rows = data ? (view === 'cards' ? data.cards : data.users) : []

  return (
    <div className="mx-auto max-w-5xl">
      <AppUsersHeader action={<ExportButton href={cardExportUrl(listQuery(params, ['view', ...CARD_FILTER_KEYS, 'sort']))} />} />
      <LoggedNote />
      {data && (
        <div className="mb-4">
          <KpiStrip items={[
            { label: 'Saved cards', value: data.stats.total },
            { label: 'Added in 7 days', value: data.stats.week },
            { label: 'Backup on', value: data.stats.users_on, hint: data.stats.users_on === 1 ? 'person' : 'people' },
          ]} />
        </div>
      )}
      <div role="group" aria-label="Show" className="mb-3 flex flex-wrap gap-2">
        <Button variant={view === 'users' ? 'secondary' : 'ghost'} aria-pressed={view === 'users'} className="pointer-coarse:h-11" onClick={() => showView('users')}><UsersIcon /> By person</Button>
        <Button variant={view === 'cards' ? 'secondary' : 'ghost'} aria-pressed={view === 'cards'} className="pointer-coarse:h-11" onClick={() => showView('cards')}><IdCardIcon /> All cards</Button>
      </div>
      {view === 'users' ? (
        <div className="mb-4 flex">
          <Search value={params.get('q') ?? ''} onChange={(q) => change({ q }, { replace: true })} label="Search people" placeholder="Search name or email" />
        </div>
      ) : (
        <>
          <FilterBar
            params={params}
            change={change}
            clear={() => change({ ...Object.fromEntries(CARD_FILTER_KEYS.map((key) => [key, ''])), view: 'cards' })}
            search={{ label: 'Search saved cards', placeholder: 'Search cards' }}
            picks={[
              { key: 'user', label: 'Owner', all: 'Any owner', options: data?.owners ?? [] },
              { key: 'exhibition', label: 'Exhibition', all: 'Any exhibition', options: data?.exhibitions ?? [] },
            ]}
            toggle={{ key: 'multi', label: 'Scanned more than once' }}
            sorts={SORTS}
            defaultSort="-updated"
          />
          <div className="mb-4 flex flex-wrap gap-3">
            <DateBox label="Changed from" value={params.get('from') ?? ''} onDone={(from) => change({ from })} />
            <DateBox label="Changed to" value={params.get('to') ?? ''} onDone={(to) => change({ to })} />
          </div>
        </>
      )}
      {cards.isError ? (
        <ErrorState title="Could not load saved cards" description={cards.error.message}>
          <Button onClick={() => void cards.refetch()}>Try again</Button>
        </ErrorState>
      ) : !data || (cards.isPlaceholderData && rows.length === 0) ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading saved cards" /></div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<IdCardIcon />}
          title={filtered ? 'Nothing matches' : 'No saved cards yet'}
          description={filtered ? 'Try a different search or filter.' : 'Cards that app users back up will show here.'}
          action={filtered ? <Button variant="outline" onClick={clear}>Clear filters</Button> : undefined}
        />
      ) : (
        <div aria-busy={cards.isPlaceholderData} className={cn('transition-opacity', cards.isPlaceholderData && 'opacity-60')}>
          <p aria-live="polite" className="mb-2 text-sm text-muted-foreground">
            {data.count} {view === 'cards' ? (data.count === 1 ? 'card' : 'cards') : data.count === 1 ? 'person' : 'people'}
          </p>
          {view === 'cards' ? <CardRows data={data} query={query} /> : <People data={data} query={query} />}
          <ListPager params={params} change={change} data={data} noun={view === 'cards' ? 'Cards' : 'People'} />
        </div>
      )}
    </div>
  )
}

export function CardPage() {
  const { id = '' } = useParams()
  const card = useCard(id)
  const state = useLocation().state as { from?: string } | null
  const c = card.data
  const text = (value: string) => <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{value || 'None'}</span>
  return (
    <div className="mx-auto max-w-3xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2 pointer-coarse:h-11"><Link to={`/app-users/cards${state?.from ?? ''}`}><ChevronLeftIcon /> Back to saved cards</Link></Button>
      {isStatus(card.error, 404) ? (
        <EmptyState icon={<IdCardIcon />} title="Card not found" description="It may have been deleted." />
      ) : c ? (
        <>
          <div className="mb-4 grid gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{c.name || 'No name'}</h1>
              <Merged card={c} />
              {c.is_favorite && <Badge variant="outline">Favourite</Badge>}
            </div>
            <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{[c.designation, c.company].filter(Boolean).join(' · ')}</p>
          </div>
          {/* Typed or scanned by strangers: plain text only, never links. */}
          <div className={cn(glass, 'p-4 sm:p-6')}>
            <DescriptionList items={[
              { label: 'Phones', value: text(c.phones.join('\n')) },
              { label: 'Emails', value: text(c.emails.join('\n')) },
              { label: 'Website', value: text(c.website) },
              { label: 'LinkedIn', value: text(c.linkedin_url) },
              { label: 'Twitter', value: text(c.twitter_handle) },
              { label: 'Exhibition', value: text(c.exhibition_name) },
              { label: 'Address', value: text(c.address), wide: true },
              { label: 'Notes', value: text(c.notes), wide: true },
              { label: 'Tags', value: text(c.tags.filter((t) => typeof t === 'string').join(', ')), wide: true },
              { label: 'Saved by', value: c.owner ? <Link to={`/app-users/${c.owner.id}`} className="underline [overflow-wrap:anywhere] pointer-coarse:inline-block pointer-coarse:py-2">{ownerName(c)}</Link> : 'No owner' },
              { label: 'Times scanned', value: c.scan_count },
              { label: 'Backed up', value: formatDateTime(c.created_at) },
              { label: 'Changed', value: formatDateTime(c.updated_at) },
              { label: 'Created on their phone', value: formatDateTime(c.created_at_client) },
              { label: 'Changed on their phone', value: formatDateTime(c.updated_at_client) },
            ]} />
          </div>
          {c.owner && c.other_cards > 0 && (
            <div className="mt-3">
              <Button asChild variant="outline" className="bg-card pointer-coarse:h-11">
                <Link to={`/app-users/cards?view=cards&user=${c.owner.id}`}><IdCardIcon /> All their cards ({c.other_cards} more)</Link>
              </Button>
            </div>
          )}
        </>
      ) : card.isError ? (
        <ErrorState title="Could not load this card" description={card.error.message}><Button onClick={() => void card.refetch()}>Try again</Button></ErrorState>
      ) : (
        <div role="status" aria-label="Loading card" className={cn(glass, 'p-4')}><SkeletonText lines={8} /></div>
      )}
    </div>
  )
}
