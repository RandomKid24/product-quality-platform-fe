import { Link } from 'react-router'
import { USER_FILTER_KEYS, USER_PARAMS, userExportUrl, useAppUsers, type AppUserStats } from '@/api/platform'
import { listQuery, type Option } from '@/api/tickets'
import { DateBox } from '@/components/DateBox'
import { FilterBar } from '@/components/FilterBar'
import { ListPager, LoadingRows } from '@/components/list'
import { AreaChart } from '@/components/ui/area-chart'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { PhoneIcon } from '@/components/ui/icons'
import { KpiStrip } from '@/components/ui/kpi-strip'
import { formatDate } from '@/lib/format'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { AppUsersHeader, ExportButton, StatusBadge } from '@/platform/parts'
import { chartDays, PROVIDER, STATUS } from '@/platform/words'

const SORTS: Option[] = [
  { value: '-created', label: 'Signed up, newest first' },
  { value: 'created', label: 'Signed up, oldest first' },
  { value: '-login', label: 'Last sign-in, newest first' },
  { value: 'login', label: 'Last sign-in, oldest first' },
]
const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))

// Straight lines: a smooth curve between counts dips below zero.
function SignUps({ stats }: { stats: AppUserStats }) {
  if (!stats.series.some((d) => d.n > 0)) return null
  return (
    <section aria-labelledby="sign-ups" className={cn(glass, 'mt-4 p-4')}>
      <h2 id="sign-ups" className="mb-2 text-sm font-semibold">Sign-ups, last 30 days</h2>
      <AreaChart smooth={false} series={[{ name: 'Sign-ups', data: stats.series.map((d) => d.n) }]} labels={chartDays(stats.series)} />
    </section>
  )
}

function Figures({ stats }: { stats: AppUserStats }) {
  return (
    <section aria-label="Figures" className="mb-4">
      <KpiStrip items={[
        { label: 'Users', value: stats.total, hint: `${stats.revoked} revoked` },
        { label: 'Active, 7 days', value: stats.active_7, hint: `${stats.active_30} in 30 days` },
        { label: 'New this month', value: stats.new_month, hint: `${stats.new_week} this week, ${stats.new_today} today` },
        { label: 'Google sign-in', value: `${stats.google_pct}%`, hint: `${stats.google} Google, ${stats.password} password` },
      ]} />
    </section>
  )
}

export function AppUsers() {
  const { params, change, clear } = useListFilters(USER_FILTER_KEYS)
  const users = useAppUsers(listQuery(params, USER_PARAMS))
  const data = users.data
  const filtered = USER_FILTER_KEYS.some((key) => params.get(key))

  return (
    <div className="mx-auto max-w-5xl">
      <AppUsersHeader action={<ExportButton href={userExportUrl(listQuery(params, [...USER_FILTER_KEYS, 'sort']))} />} />
      {data && <Figures stats={data.stats} />}
      <FilterBar
        params={params}
        change={change}
        clear={clear}
        search={{ label: 'Search app users', placeholder: 'Search name or email' }}
        picks={[
          { key: 'status', label: 'Status', all: 'Active and revoked', options: options(STATUS) },
          { key: 'provider', label: 'Sign-in method', all: 'Any sign-in method', options: options(PROVIDER) },
        ]}
        sorts={SORTS}
        defaultSort="-created"
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <DateBox label="Signed up from" value={params.get('from') ?? ''} onDone={(from) => change({ from })} />
        <DateBox label="Signed up to" value={params.get('to') ?? ''} onDone={(to) => change({ to })} />
      </div>
      {users.isError ? (
        <ErrorState title="Could not load app users" description={users.error.message}>
          <Button onClick={() => void users.refetch()}>Try again</Button>
        </ErrorState>
      ) : !data || (users.isPlaceholderData && data.results.length === 0) ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading app users" /></div>
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={<PhoneIcon />}
          title={filtered ? 'Nobody matches' : 'No app users yet'}
          description={filtered ? 'Try different filters.' : 'People who sign up in the CardSnap app will show here.'}
          action={filtered ? <Button variant="outline" onClick={clear}>Clear filters</Button> : undefined}
        />
      ) : (
        <>
          <p aria-live="polite" className="mb-2 text-sm text-muted-foreground">{data.count} {data.count === 1 ? 'person' : 'people'}</p>
          <ul aria-label="App users" aria-busy={users.isPlaceholderData} className={cn(glass, 'divide-y overflow-hidden transition-opacity', users.isPlaceholderData && 'opacity-60')}>
            {data.results.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
                {/* The picture address is never loaded: that would tell another site who is being looked at. */}
                <span aria-hidden><Avatar name={u.name || u.email} size="md" /></span>
                <div className="min-w-0 flex-1 basis-48">
                  <p className="text-sm"><Link to={`/app-users/${u.id}`} className="font-semibold [overflow-wrap:anywhere] hover:underline pointer-coarse:inline-block pointer-coarse:py-2">{u.name || u.email}</Link></p>
                  <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground [overflow-wrap:anywhere]">
                    {u.name && <span>{u.email}</span>}
                    <span>{PROVIDER[u.auth_provider] ?? u.auth_provider}</span>
                    <span>Signed up {formatDate(u.created_at)}</span>
                    <span>{u.last_login_at ? `Last sign-in ${formatDate(u.last_login_at)}` : 'Never signed in'}</span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {u.cloud_backup_enabled && <Badge variant="info">Backup on</Badge>}
                  <StatusBadge status={u.status} />
                </div>
              </li>
            ))}
          </ul>
          <ListPager params={params} change={change} data={data} noun="People" />
        </>
      )}
      {data && <SignUps stats={data.stats} />}
    </div>
  )
}
