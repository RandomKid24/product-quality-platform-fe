import { useId } from 'react'
import { useSetSwitch, type Switch as Kind } from '@/api/profile'
import { Switch } from '@/components/ui/switch'
import { showError } from '@/tickets/notices'

function Row({ item }: { item: Kind }) {
  const id = useId()
  const set = useSetSwitch()
  return (
    <li className="flex min-h-11 items-center gap-3 py-1">
      <label htmlFor={id} className="flex min-h-11 flex-1 items-center text-sm">{item.label}</label>
      {item.locked && <span id={`${id}-locked`} className="text-xs text-muted-foreground">Always on</span>}
      <Switch
        id={id}
        aria-describedby={item.locked ? `${id}-locked` : undefined}
        checked={set.isPending ? set.variables.enabled : item.enabled}
        disabled={item.locked || set.isPending}
        onCheckedChange={(enabled) => set.mutate({ kind: item.kind, enabled }, { onError: showError })}
      />
    </li>
  )
}

export const Switches = ({ kinds }: { kinds: Kind[] }) =>
  kinds.length === 0 ? (
    <p className="text-sm text-muted-foreground">There are no notification settings.</p>
  ) : (
    <ul className="divide-y">{kinds.map((k) => <Row key={k.kind} item={k} />)}</ul>
  )
