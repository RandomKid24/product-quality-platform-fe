import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useForm, type FieldValues, type UseFormSetError } from 'react-hook-form'
import { z } from 'zod'
import { isStatus } from '@/api/client'
import { SESSION_KEY } from '@/api/queryClient'
import { useCreateCompany } from '@/api/session'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CopyButton } from '@/components/ui/copy-button'
import { PlusIcon, RefreshIcon, ShieldCheckIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { toast } from '@/components/ui/toast'
import { formProblem } from '@/lib/formErrors'

const schema = z.object({ name: z.string().trim().min(1, 'This is required.') })

/**
 * For a signed-in person with no company: make one, or wait to be added to one.
 * Outside the app shell, because no menu link works without a company.
 */
export function CompanySetup({ name, email, account, banner }: { name: string; email: string; account: ReactNode; banner?: ReactNode }) {
  const create = useCreateCompany()
  const client = useQueryClient()
  const [problem, setProblem] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const { register, handleSubmit, setError, formState: { errors } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { name: '' } })
  const reload = () => client.invalidateQueries({ queryKey: SESSION_KEY })
  const submit = handleSubmit(async ({ name }) => {
    setProblem(null)
    try {
      await create.mutateAsync(name)
    } catch (error) {
      // 409: they are in a company already, so ask for the session again.
      if (isStatus(error, 409)) return void reload()
      setProblem(formProblem(error as Error, setError as UseFormSetError<FieldValues>, ['name']))
    }
  })
  // Only on a press. If they have been added, the new session opens the app.
  const check = async () => {
    setChecking(true)
    await reload()
    setChecking(false)
    if (!client.getQueryData<{ company: unknown }>(SESSION_KEY)?.company) toast.info('You have not been added to a company yet.')
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground"><ShieldCheckIcon className="size-5" /></span>
          PQ Platform
        </p>
        <div className="flex items-center gap-2"><ThemeToggle />{account}</div>
      </header>
      <main className="grid flex-1 content-center justify-items-center gap-4 p-4 pb-16">
        <div className="grid w-full max-w-md gap-4">
          {banner}
          <div className="grid gap-1 text-center">
            <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">Welcome, {name}</h1>
            <p className="text-sm text-muted-foreground">You are not part of a company yet.</p>
          </div>
          <Card className="p-5 sm:p-6">
            <section aria-labelledby="setup-create" className="grid gap-4">
              <h2 id="setup-create" className="text-base font-semibold">Create your company</h2>
              <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-3">
                <Field label="Company name" error={errors.name?.message}><Input {...register('name')} autoFocus autoComplete="organization" className="bg-card pointer-coarse:h-11" /></Field>
                {problem && <Alert variant="danger">{problem}</Alert>}
                <Button type="submit" className="w-full pointer-coarse:h-11" loading={create.isPending}>{!create.isPending && <PlusIcon />} Create company</Button>
              </form>
            </section>
          </Card>
          <Card className="bg-muted p-5 sm:p-6">
            <section aria-labelledby="setup-join" className="grid gap-3">
              <div className="grid gap-1">
                <h2 id="setup-join" className="text-base font-semibold">Joining a team?</h2>
                <p className="text-sm text-muted-foreground">Ask an owner or admin to add you. Share your email with them so they know who you are.</p>
              </div>
              {email && (
                <div className="flex items-center gap-2 rounded-md border bg-card p-2 pl-3">
                  <span className="min-w-0 flex-1 text-sm [overflow-wrap:anywhere]">{email}</span>
                  <CopyButton value={email} className="pointer-coarse:size-11" onFail={() => toast.error('Could not copy. Select the text instead.')} />
                </div>
              )}
              <Button variant="outline" className="justify-self-start bg-card pointer-coarse:h-11" loading={checking} onClick={() => void check()}>{!checking && <RefreshIcon />} Check again</Button>
            </section>
          </Card>
        </div>
      </main>
    </div>
  )
}
