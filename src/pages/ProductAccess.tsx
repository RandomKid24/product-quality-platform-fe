import { useState } from 'react'
import { grantAccess, removeAccess, saveHosting, useAccess, useHosting, useProductChange, type AccessRow, type Hosting } from '@/api/products'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CheckIcon, UserMinusIcon, UserPlusIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { useRole } from '@/lib/useRole'
import { Loaded, Panel } from '@/profile/Panel'
import { NoAccess } from '@/pages/NoAccess'
import { ProductFrame } from '@/products/ProductFrame'
import { showError } from '@/tickets/notices'

const ROLES = { owner: 'Owner', admin: 'Admin', developer: 'Developer', support: 'Support', viewer: 'Viewer' } as const

function People({ id, rows }: { id: number; rows: AccessRow[] }) {
  const change = useProductChange((row: AccessRow) => (row.has_access ? removeAccess(id, row.person.id) : grantAccess(id, row.person.id)))
  return (
    <ul aria-label="People" className="divide-y">
      {rows.map((row) => (
        <li key={row.person.id} aria-label={row.person.name} className="flex flex-wrap items-center gap-2 py-2">
          <div className="min-w-0 flex-1 basis-32 [overflow-wrap:anywhere]">
            <p className="text-sm font-medium">{row.person.name}</p>
            <p className="text-xs text-muted-foreground">{ROLES[row.role]}</p>
          </div>
          {row.always ? <Badge variant="outline">Always has access</Badge> : (
            <>
              {row.has_access && <Badge variant="success">Has access</Badge>}
              <Button size="sm" variant="outline" className="bg-card pointer-coarse:h-11" aria-label={`${row.has_access ? 'Remove access for' : 'Give access to'} ${row.person.name}`}
                disabled={change.isPending} onClick={() => change.mutate(row, { onError: showError })}>
                {row.has_access ? <><UserMinusIcon /> Remove</> : <><UserPlusIcon /> Give access</>}
              </Button>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}

const NONE = 'none'

function HostingForm({ id, hosting }: { id: number; hosting: Hosting }) {
  const saved = hosting.server_id === null ? NONE : String(hosting.server_id)
  const [server, setServer] = useState(saved)
  const [path, setPath] = useState(hosting.server_path)
  const [problem, setProblem] = useState<string | null>(null)
  const save = useProductChange((body: Parameters<typeof saveHosting>[1]) => saveHosting(id, body))
  const changed = server !== saved || path.trim() !== hosting.server_path
  const submit = async () => {
    setProblem(null)
    const server_id = server === NONE ? null : Number(server)
    try {
      const result = await save.mutateAsync({
        ...(server !== saved ? { server_id } : {}),
        // With no server the server keeps no path.
        ...(server_id !== null ? { server_path: path.trim() } : {}),
      })
      setPath(result.server_path)
      toast.success('Hosting saved.')
    } catch (error) {
      setProblem((error as Error & { fields?: Record<string, string[]> }).fields?.server_path?.join(' ') ?? (error as Error).message)
    }
  }
  return (
    <form noValidate className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void submit() }}>
      <Field label="Server" hint={hosting.servers.length === 0 ? 'No shared servers yet. Add one on the Servers page.' : undefined}>
        <Select value={server} onValueChange={setServer}>
          <SelectTrigger aria-label="Server" className="bg-card pointer-coarse:h-11"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>No server</SelectItem>
            {hosting.servers.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.name} ({s.host})</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      {server !== NONE && (
        <Field label="Folder on the server" hint="A full path, such as /var/www/my-app.">
          <Input value={path} onChange={(e) => setPath(e.target.value)} className="bg-card font-mono" autoComplete="off" autoCapitalize="none" spellCheck={false} />
        </Field>
      )}
      {problem && <Alert variant="danger">{problem}</Alert>}
      <Button type="submit" className="justify-self-start pointer-coarse:h-11" loading={save.isPending} disabled={save.isPending || !changed}>{!save.isPending && <CheckIcon />} Save hosting</Button>
    </form>
  )
}

function Page({ id }: { id: number }) {
  const access = useAccess(id)
  const hosting = useHosting(id)
  return (
    <div className="grid items-start gap-3 md:grid-cols-2">
      <Panel id="access" title="Who can open this product" hint="Owners and admins open every product.">
        <Loaded query={access} what="access">{(data) => <People id={id} rows={data.results} />}</Loaded>
      </Panel>
      <Panel id="hosting" title="Hosting">
        <Loaded query={hosting} what="hosting">{(data) => <HostingForm id={id} hosting={data} />}</Loaded>
      </Panel>
    </div>
  )
}

export function ProductAccess() {
  const { manager } = useRole()
  if (!manager) return <NoAccess message="Only owners and admins can manage access and hosting." />
  return <ProductFrame>{(product) => <Page id={product.id} />}</ProductFrame>
}
