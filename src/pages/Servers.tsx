import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useAddServer, useDeleteServer, useServers, type Server } from '@/api/servers'
import { LoadingRows } from '@/components/list'
import { Modal } from '@/components/Modal'
import { Alert } from '@/components/ui/alert'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { PlusIcon, ServerIcon, TrashIcon, XIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'
import { toast } from '@/components/ui/toast'
import { formatDate } from '@/lib/format'
import { formProblem } from '@/lib/formErrors'
import { cn } from '@/lib/utils'
import { showError } from '@/tickets/notices'

const required = z.string().trim().min(1, 'This is required.')
const schema = z.object({ name: required, host: required, username: required, password: z.string().min(1, 'This is required.') })

function AddDialog({ onClose }: { onClose: () => void }) {
  const add = useAddServer()
  const [problem, setProblem] = useState<string | null>(null)
  const { register, handleSubmit, setError, setValue, formState: { errors } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', host: '', username: '', password: '' },
  })
  const submit = handleSubmit(async (values) => {
    setProblem(null)
    try {
      await add.mutateAsync(values)
      setValue('password', '')
      add.reset() // drops the sent password from memory
      toast.success('Server added.')
      onClose()
    } catch (error) {
      setProblem(formProblem(error as Error, setError, Object.keys(schema.shape)))
    }
  })
  return (
    <Modal title="Add server" onClose={onClose}>
      <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-4">
        <Field label="Name" error={errors.name?.message}><Input {...register('name')} autoComplete="off" /></Field>
        <Field label="Host" error={errors.host?.message} hint="A domain name or IP address."><Input {...register('host')} autoComplete="off" autoCapitalize="none" spellCheck={false} /></Field>
        <Field label="Username" error={errors.username?.message}><Input {...register('username')} autoComplete="off" autoCapitalize="none" spellCheck={false} /></Field>
        <Field label="Password" error={errors.password?.message} hint="It is saved encrypted and is never shown again.">
          <PasswordInput {...register('password')} autoComplete="new-password" />
        </Field>
        {problem && <Alert variant="danger">{problem}</Alert>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" className="pointer-coarse:h-11" onClick={onClose}><XIcon /> Cancel</Button>
          <Button type="submit" className="pointer-coarse:h-11" loading={add.isPending} disabled={add.isPending}>{!add.isPending && <PlusIcon />} Add server</Button>
        </div>
      </form>
    </Modal>
  )
}

const warning = (server: Server | null) =>
  !server || server.projects.length === 0
    ? 'No project uses it.'
    : `These projects will no longer have a server: ${server.projects.map((p) => p.name).join(', ')}.`

export function Servers() {
  const servers = useServers()
  const remove = useDeleteServer()
  const [adding, setAdding] = useState(false)
  const [asking, setAsking] = useState<Server | null>(null)
  const list = servers.data?.results
  const addButton = <Button className="pointer-coarse:h-11" onClick={() => setAdding(true)}><PlusIcon /> Add server</Button>
  const confirm = () => {
    if (!asking) return
    setAsking(null)
    remove.mutate(asking.id, { onSuccess: () => toast.success('Server deleted.'), onError: showError })
  }
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Servers</h1>
        <p aria-live="polite" className="text-sm text-muted-foreground">{list && `${list.length} ${list.length === 1 ? 'server' : 'servers'}`}</p>
        {!!list?.length && <div className="ml-auto">{addButton}</div>}
      </div>
      {servers.isError ? (
        <ErrorState title="Could not load servers" description={servers.error.message}><Button onClick={() => void servers.refetch()}>Try again</Button></ErrorState>
      ) : !list ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading servers" /></div>
      ) : list.length === 0 ? (
        <EmptyState icon={<ServerIcon />} title="No servers yet" description="Shared servers that host your projects will show here." action={addButton} />
      ) : (
        <ul aria-label="Servers" className={cn(glass, 'divide-y overflow-hidden')}>
          {list.map((s) => (
            <li key={s.id} aria-label={s.name} className="flex flex-wrap items-start gap-x-3 gap-y-2 p-4">
              <span aria-hidden className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground"><ServerIcon /></span>
              <div className="min-w-0 flex-1 basis-48 [overflow-wrap:anywhere]">
                <p className="text-sm font-semibold">{s.name}</p>
                <p className="text-sm text-muted-foreground">{s.username}@{s.host}</p>
                <p className="text-xs text-muted-foreground">Added by {s.added_by.name} on {formatDate(s.created_at)}</p>
                <p className="text-xs text-muted-foreground">{s.projects.length ? `Hosts: ${s.projects.map((p) => (p.path ? `${p.name} (${p.path})` : p.name)).join(', ')}` : 'No projects on it'}</p>
              </div>
              <Badge variant={s.has_password ? 'success' : 'outline'}>{s.has_password ? 'Password saved' : 'No password'}</Badge>
              <Button size="sm" variant="outline" className="bg-card pointer-coarse:h-11" aria-label={`Delete ${s.name}`} disabled={remove.isPending} onClick={() => setAsking(s)}><TrashIcon /> Delete</Button>
            </li>
          ))}
        </ul>
      )}
      {adding && <AddDialog onClose={() => setAdding(false)} />}
      <AlertDialog
        open={!!asking}
        onOpenChange={(open) => !open && setAsking(null)}
        title={`Delete ${asking?.name ?? ''}?`}
        description={warning(asking)}
        confirmLabel="Delete server"
        destructive
        onConfirm={confirm}
      />
    </div>
  )
}
