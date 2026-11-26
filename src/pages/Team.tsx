import { Link } from 'react-router'
import { TEAM_FILTER_KEYS, TEAM_PARAMS, useTeam } from '@/api/team'
import { listQuery, useMeta, type Option } from '@/api/tickets'
import { FilterBar } from '@/components/FilterBar'
import { ListPager, LoadingRows } from '@/components/list'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { PlusIcon, UsersIcon } from '@/components/ui/icons'
import { formatDate } from '@/lib/format'
import { useListFilters } from '@/lib/useListFilters'
import { cn } from '@/lib/utils'
import { MemberTags } from '@/team/RoleBadge'

const SORTS: Option[] = [
  { value: '-role', label: 'Role, owner first' }, // the server's order: "-role" is highest first
  { value: 'role', label: 'Role, owner last' },
  { value: 'name', label: 'Username, A to Z' },
  { value: '-name', label: 'Username, Z to A' },
  { value: '-joined', label: 'Joined, newest first' },
  { value: 'joined', label: 'Joined, oldest first' },
]

export function Team() {
  const { params, change, clear } = useListFilters(TEAM_FILTER_KEYS)
  const team = useTeam(listQuery(params, TEAM_PARAMS))
  const roles = useMeta().data?.roles
  const data = team.data
  const filtered = TEAM_FILTER_KEYS.some((key) => params.get(key))
  const add = data?.can_manage ? <Button asChild><Link to="/team/new"><PlusIcon /> Add member</Link></Button> : undefined

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
        <p aria-live="polite" className="text-sm text-muted-foreground">{data && `${data.count} ${data.count === 1 ? 'person' : 'people'}`}</p>
        <div className="ml-auto">{add}</div>
      </div>
      <FilterBar
        params={params}
        change={change}
        clear={clear}
        search={{ label: 'Search team', placeholder: data?.can_manage ? 'Search name, username or email' : 'Search name or username' }}
        picks={[{
          key: 'role', label: 'Role', all: 'All roles',
          options: (roles ?? []).map((r) => ({ value: r.value, label: data ? `${r.label} (${data.role_counts[r.value] ?? 0})` : r.label })),
        }]}
        sorts={SORTS}
        defaultSort="-role"
      />
      {team.isError ? (
        <ErrorState title="Could not load the team" description={team.error.message}>
          <Button onClick={() => void team.refetch()}>Try again</Button>
        </ErrorState>
      ) : !data || (team.isPlaceholderData && data.results.length === 0) ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading team" /></div>
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={<UsersIcon />}
          title={filtered ? 'Nobody matches' : 'Nobody here yet'}
          description={filtered ? 'Try a different search or role.' : 'People in your company will show here.'}
          action={filtered ? <Button variant="outline" onClick={clear}>Clear filters</Button> : add}
        />
      ) : (
        <>
          <ul aria-busy={team.isPlaceholderData} className={cn(glass, 'divide-y overflow-hidden transition-opacity', team.isPlaceholderData && 'opacity-60')}>
            {data.results.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
                <span aria-hidden><Avatar name={m.name} size="md" /></span>
                <div className="min-w-0 flex-1 basis-48">
                  <p className="text-sm">
                    <Link to={`/team/${m.id}`} className="font-semibold [overflow-wrap:anywhere] hover:underline pointer-coarse:inline-block pointer-coarse:py-2">{m.name}</Link>
                    {m.is_you && <span className="text-muted-foreground"> (you)</span>}
                  </p>
                  <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground [overflow-wrap:anywhere]">
                    <span>@{m.username}</span>
                    {m.email && <span>{m.email}</span>}
                    <span>Joined {formatDate(m.joined_at)}</span>
                  </p>
                </div>
                <MemberTags member={m} roles={roles} />
              </li>
            ))}
          </ul>
          <ListPager params={params} change={change} data={data} noun="People" />
        </>
      )}
    </div>
  )
}
