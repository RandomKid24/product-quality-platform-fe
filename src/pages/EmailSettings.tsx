import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { useEmailSettings, useRemoveEmail, useSaveEmail, useTestEmail, type EmailSettings as Settings } from '@/api/platform'
import { LoadingRows } from '@/components/list'
import { Alert } from '@/components/ui/alert'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { AreaChart } from '@/components/ui/area-chart'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { PageHeader } from '@/components/ui/app-shell'
import { MailIcon, SaveIcon, SendIcon, TrashIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { KpiStrip } from '@/components/ui/kpi-strip'
import { Field } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'
import { toast } from '@/components/ui/toast'
import { formatDateTime } from '@/lib/format'
import { formProblem } from '@/lib/formErrors'
import { cn } from '@/lib/utils'
import { chartDays } from '@/platform/words'
import { showError } from '@/tickets/notices'

const FIELDS = ['api_url', 'mailbox_id', 'from_address', 'api_key']

/** The server's own rules, checked here first so a mistake shows without sending the key. */
const schema = (saved: Settings) => z.object({
  api_url: z.string().trim().startsWith('https://', 'The API URL must start with https://').max(300, 'Use at most 300 characters.'),
  mailbox_id: z.string().trim().min(1, 'Enter the mailbox ID.').max(120, 'Use at most 120 characters.'),
  from_address: z.string().trim().min(1, 'Enter the mailbox’s email address.').includes('@', { message: 'Enter the mailbox’s email address.' }).max(254, 'Use at most 254 characters.'),
  api_key: z.string(),
}).superRefine((values, context) => {
  if (values.api_key.trim()) return
  const message = !saved.has_saved_key ? 'Enter the API key.' : values.api_url !== saved.api_url ? 'Enter the API key again to change the API URL.' : ''
  if (message) context.addIssue({ code: 'custom', path: ['api_key'], message })
})

function SettingsForm({ saved }: { saved: Settings }) {
  const save = useSaveEmail()
  const [problem, setProblem] = useState<string | null>(null)
  const start = { api_url: saved.api_url, mailbox_id: saved.mailbox_id, from_address: saved.from_address, api_key: '' }
  const { register, control, handleSubmit, setError, reset, formState: { errors } } = useForm<typeof start>({
    resolver: zodResolver(schema(saved)),
    defaultValues: start,
  })
  const urlChanged = useWatch({ control, name: 'api_url' }).trim() !== saved.api_url
  const submit = handleSubmit(async (values) => {
    setProblem(null)
    try {
      await save.mutateAsync(values)
      reset({ ...values, api_key: '' })
      save.reset() // drops the sent key from memory
      toast.success('Email settings saved.')
    } catch (error) {
      setProblem(formProblem(error as Error, setError, FIELDS))
    }
  })
  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-4">
      <Field label="API URL" error={errors.api_url?.message}><Input {...register('api_url')} type="url" autoComplete="off" spellCheck={false} className="bg-card" /></Field>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Field label="Mailbox ID" error={errors.mailbox_id?.message}><Input {...register('mailbox_id')} autoComplete="off" spellCheck={false} className="bg-card" /></Field>
        <Field label="From address" error={errors.from_address?.message}><Input {...register('from_address')} type="email" autoComplete="off" className="bg-card" /></Field>
      </div>
      <Field
        label="API key"
        error={errors.api_key?.message}
        hint={!saved.has_saved_key ? undefined : urlChanged ? 'You changed the API URL, so enter the key again.' : 'Blank keeps the saved key.'}
      >
        <PasswordInput {...register('api_key')} autoComplete="new-password" className="[&_input]:bg-card" />
      </Field>
      {problem && <Alert variant="danger">{problem}</Alert>}
      <div><Button type="submit" className="pointer-coarse:h-11" loading={save.isPending} disabled={save.isPending}>{!save.isPending && <SaveIcon />} Save settings</Button></div>
    </form>
  )
}

function Current({ data }: { data: Settings }) {
  const test = useTestEmail()
  const remove = useRemoveEmail()
  const [removing, setRemoving] = useState(false)
  const send = () => test.mutate(undefined, { onSuccess: (answer) => toast.success(answer.message) })
  const confirm = () => {
    setRemoving(false)
    test.reset()
    remove.mutate(undefined, { onSuccess: () => toast.success('Saved email settings removed.'), onError: showError })
  }
  return (
    <section aria-labelledby="current" className={cn(glass, 'grid gap-3 p-4 nav:p-5')}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="current" className="text-base font-semibold">Sending now</h2>
        <Badge variant={data.active ? 'success' : 'danger'}>{data.active ? (data.active.source === 'ui' ? 'Saved here' : 'From server settings') : 'Not set up'}</Badge>
      </div>
      <p className="text-sm [overflow-wrap:anywhere]">
        {data.active ? `Email goes through ${data.active.api_url}, from ${data.active.from_address || 'no address'}.` : 'No working email settings. Save them below.'}
      </p>
      {data.updated_at && <p className="text-xs text-muted-foreground">Saved {formatDateTime(data.updated_at)}{data.updated_by && ` by ${data.updated_by}`}</p>}
      {data.problem && <Alert variant="danger" className="[overflow-wrap:anywhere]">{data.problem}</Alert>}
      {data.sender_mismatch && (
        <Alert variant="danger" className="[overflow-wrap:anywhere]">The server sends as {data.default_from}, which is not the allowed mailbox, so email will be refused. Save the settings here, or change the server’s sender address.</Alert>
      )}
      {test.error && <Alert variant="danger" className="[overflow-wrap:anywhere]">{test.error.message}</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="bg-card pointer-coarse:h-11" loading={test.isPending} disabled={test.isPending || remove.isPending} onClick={send}>{!test.isPending && <SendIcon />} Send me a test email</Button>
        {data.has_saved_key && <Button variant="outline" className="bg-card pointer-coarse:h-11" disabled={remove.isPending || test.isPending} onClick={() => setRemoving(true)}><TrashIcon /> Remove saved settings</Button>}
      </div>
      <AlertDialog
        open={removing}
        onOpenChange={setRemoving}
        title="Remove the saved email settings?"
        description="The saved key is deleted. If the server has its own email settings, those are used instead. If not, email stops being sent."
        confirmLabel="Remove settings"
        destructive
        onConfirm={confirm}
      />
    </section>
  )
}

function Sent({ data }: { data: Settings }) {
  const { stats, recent } = data
  return (
    <>
      <KpiStrip items={[
        { label: 'Sent today', value: stats.today },
        { label: 'This week', value: stats.week },
        { label: 'This month', value: stats.month, hint: `${stats.total} in total` },
        { label: 'Failed, 30 days', value: stats.failed },
      ]} />
      {stats.series.some((d) => d.n > 0) && (
        <section aria-labelledby="sent-chart" className={cn(glass, 'grid gap-2 p-4')}>
          <h2 id="sent-chart" className="text-sm font-semibold">Sent, last 30 days</h2>
          <AreaChart smooth={false} series={[{ name: 'Sent', data: stats.series.map((d) => d.n) }]} labels={chartDays(stats.series)} />
        </section>
      )}
      <section aria-labelledby="recent" className={cn(glass, 'grid gap-1 p-4')}>
        <h2 id="recent" className="text-base font-semibold">Recent email</h2>
        {recent.length === 0 ? <EmptyState icon={<MailIcon />} title="No email sent yet" /> : (
          <ul className="divide-y">
            {recent.map((m, i) => (
              <li key={i} className="flex flex-wrap items-start gap-x-3 gap-y-1 py-3">
                <div className="min-w-0 flex-1 basis-48 text-sm [overflow-wrap:anywhere]">
                  <p className="font-medium">{m.subject}</p>
                  <p className="text-xs text-muted-foreground">To {m.to_addrs} · {formatDateTime(m.created_at)}</p>
                  {m.error && <p className="text-xs text-destructive">{m.error}</p>}
                </div>
                <Badge variant={m.status === 'sent' ? 'success' : 'danger'}>{m.status === 'sent' ? 'Sent' : 'Failed'}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

export function EmailSettings() {
  const settings = useEmailSettings()
  const data = settings.data
  return (
    <div>
      <PageHeader title="Email settings" description="How the whole system sends email, for every company." className="mb-4" />
      {data ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
          <div className="grid gap-4">
            <Current data={data} />
            <section aria-labelledby="edit" className={cn(glass, 'grid gap-4 p-4 nav:p-5')}>
              <h2 id="edit" className="text-base font-semibold">Mailbox</h2>
              {/* A new form when what is saved changes, such as after removing it. */}
              <SettingsForm key={data.updated_at ?? 'none'} saved={data} />
            </section>
          </div>
          <div className="grid gap-4">
            <Sent data={data} />
          </div>
        </div>
      ) : settings.isError ? (
        <ErrorState title="Could not load email settings" description={settings.error.message}><Button onClick={() => void settings.refetch()}>Try again</Button></ErrorState>
      ) : (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading email settings" /></div>
      )}
    </div>
  )
}
