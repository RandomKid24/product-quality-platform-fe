export const namedOptions = (list: { id: number; name: string }[]) => list.map((n) => ({ value: String(n.id), label: n.name }))
