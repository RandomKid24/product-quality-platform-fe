import type { Profile } from '@/api/profile'
import { FlameIcon } from '@/components/ui/icons'
import { formatDate, formatDateTime } from '@/lib/format'

/** Everything here is written by the server, and shown as text. */
export function Activity({ profile }: { profile: Profile }) {
  return (
    <div className="grid gap-4 text-sm">
      {(profile.joined_at || profile.last_login) && (
        <p className="flex flex-wrap gap-x-3 text-muted-foreground">
          {profile.joined_at && <span>Joined {formatDate(profile.joined_at)}</span>}
          {profile.last_login && <span>Last sign in {formatDateTime(profile.last_login)}</span>}
        </p>
      )}
      {/* The website shows a streak from 2 days up. */}
      {profile.on_time_streak >= 2 && (
        <p className="flex items-center gap-2 font-medium"><FlameIcon className="size-4 text-warning" /> <span>{profile.on_time_streak}-day on-time streak</span></p>
      )}
      {profile.milestones.map((line) => <p key={line} className="font-medium">{line}</p>)}
      <dl className="divide-y">
        {profile.stats.map((stat) => (
          <div key={stat.label} className="flex justify-between gap-3 py-2">
            <dt className="text-muted-foreground">{stat.label}</dt>
            <dd className="font-medium tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-2">
        <h3 className="font-semibold">Recent activity</h3>
        {profile.recent.length === 0 ? (
          <p className="text-muted-foreground">Nothing yet.</p>
        ) : (
          <ul className="grid gap-3">
            {profile.recent.map((item) => (
              <li key={item.id}>
                <p className="[overflow-wrap:anywhere]">{item.title}</p>
                <p className="text-xs text-muted-foreground">{formatDateTime(item.created_at)}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
