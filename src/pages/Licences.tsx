import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useCheckLicence, useIssueLicence, useLicences, type Licence } from '@/api/licences'
import { CopyField } from '@/components/CopyField'
import { LoadingRows } from '@/components/list'
import { TextArea } from '@/components/TextArea'
import { Alert } from '@/components/ui/alert'
import { PageHeader } from '@/components/ui/app-shell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CopyButton } from '@/components/ui/copy-button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { KeyIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { formatDate, todayInIndia } from '@/lib/format'
import { formProblem } from '@/lib/formErrors'
import { cn } from '@/lib/utils'

const MACHINE = /^[0-9A-F]{4}(-[0-9A-F]{4}){3}$/
const FIELDS = ['customer', 'machine', 'days', 'note']
const PRESETS = [30, 90, 365]

/** The server's own rules, checked here first so a typo shows before anything is sent. */
const schema = z.object({
  customer: z.string().trim().min(1, 'Enter the shop or customer name.').max(120, 'Use at most 120 characters.'),
  machine: z.string().trim().toUpperCase().regex(MACHINE, 'A machine ID looks like 1A2B-3C4D-5E6F-7A8B. Copy it from the app’s licence screen.'),
  days: z.number({ error: 'Enter the number of days.' }).int('Use whole days.').min(1, 'Use at least 1 day.').max(3650, 'Use at most 3650 days.'),
  note: z.string().trim().max(255, 'Use at most 255 characters.'),
})
type Values = z.input<typeof schema>

function IssueForm() {
  const issue = useIssueLicence()
  const [made, setMade] = useState<Licence | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const { register, handleSubmit, setError, setValue, reset, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { customer: '', machine: '', days: 365, note: '' },
  })
  const submit = handleSubmit(async (values) => {
    setProblem(null)
    try {
      const licence = await issue.mutateAsync(schema.parse(values))
      setMade(licence)
      reset({ customer: '', machine: '', days: values.days, note: '' })
      toast.success('Licence made.')
    } catch (error) {
      setMade(null)
      setProblem(formProblem(error as Error, setError, FIELDS))
    }
  })
  return (
    <section aria-labelledby="issue" className={cn(glass, 'grid gap-4 p-4 nav:p-5')}>
      <h2 id="issue" className="text-base font-semibold">Make a licence</h2>
      <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-4">
        <Field label="Shop or customer" error={errors.customer?.message}><Input {...register('customer')} autoComplete="off" className="bg-card" /></Field>
        <Field label="Machine ID" error={errors.machine?.message} hint="Shown on the app’s licence screen on the shop’s PC. The key works on that PC only.">
          <Input {...register('machine')} autoComplete="off" spellCheck={false} placeholder="1A2B-3C4D-5E6F-7A8B" className="bg-card font-mono uppercase" />
        </Field>
        <Field label="Days valid" error={errors.days?.message}>
          <div className="flex flex-wrap items-center gap-2">
            <Input {...register('days', { valueAsNumber: true })} type="number" inputMode="numeric" min={1} max={3650} className="w-28 bg-card" />
            {PRESETS.map((n) => (
              <Button key={n} type="button" variant="outline" className="bg-card pointer-coarse:h-11" onClick={() => setValue('days', n, { shouldValidate: true })}>{n} days</Button>
            ))}
          </div>
        </Field>
        <Field label="Note (optional)" error={errors.note?.message}><Input {...register('note')} autoComplete="off" className="bg-card" /></Field>
        {problem && <Alert variant="danger">{problem}</Alert>}
        <div><Button type="submit" className="pointer-coarse:h-11" loading={issue.isPending} disabled={issue.isPending}>{!issue.isPending && <KeyIcon />} Make licence</Button></div>
      </form>
      {made && (
        <div className="grid gap-2 border-t pt-4" role="status">
          <p className="text-sm [overflow-wrap:anywhere]">Licence for <strong>{made.customer}</strong>, PC {made.machine}, valid {formatDate(made.issued_on)} to {formatDate(made.expires_on)}.</p>
          <CopyField label="Licence key" value={made.key} about={`for ${made.customer}`} />
          <p className="text-xs text-muted-foreground">Copy it with the button and paste it as one piece. Some apps change double hyphens or line breaks.</p>
        </div>
      )}
    </section>
  )
}

function CheckForm() {
  const check = useCheckLicence()
  const [key, setKey] = useState('')
  const [machine, setMachine] = useState('')
  const result = check.data
  return (
    <section aria-labelledby="check" className={cn(glass, 'grid gap-4 p-4 nav:p-5')}>
      <h2 id="check" className="text-base font-semibold">Check a key</h2>
      <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (key.trim()) check.mutate({ key, machine }) }}>
        <Field label="Licence key"><TextArea value={key} onChange={(e) => setKey(e.target.value)} rows={4} spellCheck={false} autoComplete="off" className="font-mono text-xs" /></Field>
        <Field label="Machine ID (optional)" hint="Fill it in to check the key is for that PC.">
          <Input value={machine} onChange={(e) => setMachine(e.target.value)} autoComplete="off" spellCheck={false} className="bg-card font-mono uppercase" />
        </Field>
        <div><Button type="submit" variant="outline" className="bg-card pointer-coarse:h-11" loading={check.isPending} disabled={check.isPending || !key.trim()}>Check key</Button></div>
      </form>
      {check.error && <Alert variant="danger">{check.error.message}</Alert>}
      {result && (
        <Alert variant={result.valid ? 'success' : 'danger'} className="[overflow-wrap:anywhere]">
          {result.message}{result.machine && ` PC ${result.machine}.`}
        </Alert>
      )}
    </section>
  )
}

function Issued({ licences }: { licences: Licence[] }) {
  const [search, setSearch] = useState('')
  const today = todayInIndia()
  const needle = search.trim().toLowerCase()
  const shown = needle ? licences.filter((l) => `${l.customer} ${l.machine} ${l.note}`.toLowerCase().includes(needle)) : licences
  return (
    <section aria-labelledby="issued" className={cn(glass, 'grid gap-3 p-4 nav:p-5')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="issued" className="text-base font-semibold">Issued licences</h2>
        {licences.length > 0 && <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or machine" aria-label="Search licences" className="w-60 bg-card" />}
      </div>
      {licences.length === 0 ? (
        <EmptyState icon={<KeyIcon />} title="No licences yet" description="Licences you make here are listed so you can copy them again." />
      ) : shown.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No licence matches “{search.trim()}”.</p>
      ) : (
        <ul className="grid divide-y">
          {shown.map((l) => (
            <li key={l.id} className="flex items-start gap-3 py-3">
              <div className="grid min-w-0 flex-1 gap-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium [overflow-wrap:anywhere]">{l.customer}</span>
                  <Badge variant={l.expires_on < today ? 'danger' : 'success'}>{l.expires_on < today ? 'Expired' : 'Active'}</Badge>
                </div>
                <span className="font-mono text-xs text-muted-foreground">{l.machine}</span>
                <span className="text-xs text-muted-foreground">
                  {formatDate(l.issued_on)} to {formatDate(l.expires_on)} ({l.days} days){l.issued_by && `, made by ${l.issued_by.name}`}
                </span>
                {l.note && <span className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{l.note}</span>}
              </div>
              <CopyButton value={l.key} aria-label={`Copy key for ${l.customer}`} onFail={() => toast.error('Could not copy. Open the key and copy it yourself.')} className="size-9 shrink-0 bg-card pointer-coarse:size-11" />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function Licences() {
  const list = useLicences()
  const data = list.data
  return (
    <div>
      <PageHeader title="Licences" description="Licence keys for Beforth Retail. Each key works on one shop PC." className="mb-4" />
      {data ? (
        <div className="grid gap-4">
          {!data.configured && (
            <Alert variant="danger">This server cannot sign licences yet: the signing key is not set up. Ask whoever runs the server to set LICENSE_PRIVATE_KEY.</Alert>
          )}
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
            <div className="grid gap-4">
              <IssueForm />
              <CheckForm />
            </div>
            <Issued licences={data.licences} />
          </div>
        </div>
      ) : list.isError ? (
        <ErrorState title="Could not load licences" description={list.error.message}><Button onClick={() => void list.refetch()}>Try again</Button></ErrorState>
      ) : (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading licences" /></div>
      )}
    </div>
  )
}
