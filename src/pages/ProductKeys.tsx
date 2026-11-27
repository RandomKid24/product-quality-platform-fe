import { useState } from 'react'
import { isStatus } from '@/api/client'
import { createKey, revokeKey, rotateKey, useApiKeys, useNewKey, useProductChange, type ApiKey, type Grace, type NewApiKey } from '@/api/products'
import { CopyField } from '@/components/CopyField'
import { Modal } from '@/components/Modal'
import { Alert } from '@/components/ui/alert'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BanIcon, CheckIcon, PlusIcon, RefreshIcon, XIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatDate, formatDateTime } from '@/lib/format'
import { useRole } from '@/lib/useRole'
import { NoAccess } from '@/pages/NoAccess'
import { Loaded, Panel } from '@/profile/Panel'
import { ProductFrame } from '@/products/ProductFrame'
import { showError } from '@/tickets/notices'

const STATES: Record<ApiKey['state'], { label: string; variant: 'success' | 'outline' }> = {
  active: { label: 'Working', variant: 'success' }, expiring: { label: 'Working, ends soon', variant: 'outline' },
  expired: { label: 'Ended', variant: 'outline' }, revoked: { label: 'Revoked', variant: 'outline' },
}
const GRACE: { value: Grace; label: string }[] = [
  { value: 'now', label: 'Stop it now' }, { value: '1d', label: 'Keep it for 1 day' }, { value: '7d', label: 'Keep it for 7 days' },
]

/** The only place a whole key is ever shown. It lives in this screen's memory and goes when the box closes. */
function Shown({ made, onClose }: { made: NewApiKey; onClose: () => void }) {
  return (
    <Modal title="Copy your key now" description="It is shown only this once. If you lose it, rotate the key to get a new one." onClose={onClose}>
      <div className="grid gap-4">
        <CopyField label={`Key “${made.api_key.name}”`} value={made.key} />
        <Button className="justify-self-end pointer-coarse:h-11" onClick={onClose}><CheckIcon /> I have saved it</Button>
      </div>
    </Modal>
  )
}

function Rotate({ apiKey, onClose, onMade }: { apiKey: ApiKey; onClose: () => void; onMade: (made: NewApiKey) => void }) {
  const [grace, setGrace] = useState<Grace>('1d')
  const [problem, setProblem] = useState<string | null>(null)
  const rotate = useNewKey((value: Grace) => rotateKey(apiKey.id, value))
  const run = async () => {
    setProblem(null)
    try {
      const made = await rotate.mutateAsync(grace)
      rotate.reset() // drops the key from the query library
      onMade(made)
    } catch (error) {
      // 409: this key no longer works. The list behind has been asked again.
      setProblem(isStatus(error, 409) ? `${(error as Error).message} Create a new key instead.` : (error as Error).message)
    }
  }
  return (
    <Modal title={`Rotate “${apiKey.name}”`} description="You get a new key. Choose how long the old one keeps working." onClose={onClose}>
      <div className="grid gap-4">
        <Field label="The old key">
          <Select value={grace} onValueChange={(v) => setGrace(v as Grace)}>
            <SelectTrigger aria-label="The old key" className="pointer-coarse:h-11"><SelectValue /></SelectTrigger>
            <SelectContent>{GRACE.map((g) => <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        {problem && <Alert variant="danger">{problem}</Alert>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" className="pointer-coarse:h-11" onClick={onClose}><XIcon /> Cancel</Button>
          <Button className="pointer-coarse:h-11" loading={rotate.isPending} disabled={rotate.isPending} onClick={(e) => { if (e.detail < 2) void run() }}>
            {!rotate.isPending && <RefreshIcon />} Rotate key
          </Button>
        </div>
      </div>
    </Modal>
  )
}

function Keys({ id }: { id: number }) {
  const keys = useApiKeys(id)
  const create = useNewKey((name: string) => createKey(id, name))
  const revoke = useProductChange(revokeKey)
  const [name, setName] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [made, setMade] = useState<NewApiKey | null>(null)
  const [rotating, setRotating] = useState<ApiKey | null>(null)
  const [asking, setAsking] = useState<ApiKey | null>(null)
  const run = async () => {
    if (create.isPending) return
    setProblem(null)
    try {
      const result = await create.mutateAsync(name.trim())
      create.reset()
      setMade(result)
      setName('')
    } catch (error) {
      setProblem((error as Error).message)
    }
  }
  return (
    <Panel id="keys" title="API keys" hint="An app uses a key to send errors and feedback into this product.">
      <Loaded query={keys} what="API keys">
        {(data) => data.results.length === 0 ? <p className="text-sm text-muted-foreground">No keys yet. Create one to connect your app.</p> : (
          <ul aria-label="API keys" className="divide-y">
            {data.results.map((k) => {
              const works = k.state === 'active' || k.state === 'expiring'
              return (
                <li key={k.id} aria-label={k.name} className="flex flex-wrap items-center gap-2 py-3">
                  <div className="min-w-0 flex-1 basis-48 [overflow-wrap:anywhere]">
                    <p className="text-sm font-medium">{k.name} <span className="font-mono text-xs text-muted-foreground">{k.prefix}…</span></p>
                    <p className="text-xs text-muted-foreground">
                      Created {formatDate(k.created_at)}. {k.last_used_at ? `Last used ${formatDateTime(k.last_used_at)}.` : 'Never used.'}
                      {k.revoked_at ? ` Revoked ${formatDateTime(k.revoked_at)}.` : k.expires_at ? ` ${k.state === 'expired' ? 'Ended' : 'Ends'} ${formatDateTime(k.expires_at)}.` : ''}
                    </p>
                  </div>
                  <Badge variant={STATES[k.state].variant}>{STATES[k.state].label}</Badge>
                  {works && <Button size="sm" variant="outline" className="bg-card pointer-coarse:h-11" aria-label={`Rotate ${k.name}`} onClick={() => setRotating(k)}><RefreshIcon /> Rotate</Button>}
                  {!k.revoked_at && <Button size="sm" variant="ghost" className="pointer-coarse:h-11" aria-label={`Revoke ${k.name}`} disabled={revoke.isPending} onClick={() => setAsking(k)}><BanIcon /> Revoke</Button>}
                </li>
              )
            })}
          </ul>
        )}
      </Loaded>
      <form noValidate className="grid gap-2 border-t pt-3" onSubmit={(e) => { e.preventDefault(); void run() }}>
        <Field label="Name for a new key" hint="Optional, such as “Live website”."><Input value={name} onChange={(e) => setName(e.target.value)} className="bg-card" autoComplete="off" /></Field>
        {problem && <Alert variant="danger">{problem}</Alert>}
        <Button type="submit" className="justify-self-start pointer-coarse:h-11" loading={create.isPending} disabled={create.isPending}>{!create.isPending && <PlusIcon />} Create key</Button>
      </form>
      {made && <Shown made={made} onClose={() => setMade(null)} />}
      {rotating && <Rotate apiKey={rotating} onClose={() => setRotating(null)} onMade={(result) => { setRotating(null); setMade(result) }} />}
      <AlertDialog open={!!asking} onOpenChange={(open) => !open && setAsking(null)} title={`Revoke “${asking?.name ?? ''}”?`} destructive confirmLabel="Revoke key"
        description="Apps using this key stop working at once. This cannot be undone." onConfirm={() => asking && revoke.mutate(asking.id, { onError: showError })} />
    </Panel>
  )
}

export function ProductKeys() {
  const { role, manager } = useRole()
  if (!manager && role !== 'developer') return <NoAccess message="Only owners, admins and developers can manage API keys." />
  return <ProductFrame>{(product) => <Keys id={product.id} />}</ProductFrame>
}
