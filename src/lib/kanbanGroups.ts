import type { OrderlaneGroup, OrderlaneStatus } from '@/components/ui/orderlane-kanban'

/** A group's name and the server values that belong in it. */
export type GroupRule = [label: string, keys: string[]]

/** Puts the server's columns into named groups, keeping their order. A value no rule names still shows, under "Other". */
export function kanbanGroups(columns: OrderlaneStatus[], rules: GroupRule[]): OrderlaneGroup[] {
  const named = new Set(rules.flatMap(([, keys]) => keys))
  return [
    ...rules.map(([label, keys]) => ({ id: label, label, statuses: columns.filter((c) => keys.includes(c.key)) })),
    { id: 'Other', label: 'Other', statuses: columns.filter((c) => !named.has(c.key)) },
  ].filter((g) => g.statuses.length > 0)
}
