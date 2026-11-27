import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, type FieldValues, type UseFormSetError } from 'react-hook-form'
import { z } from 'zod'
import { isStatus } from '@/api/client'
import { useCreateCompany } from '@/api/session'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { glass } from '@/components/ui/floating-shell'
import { PlusIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { SESSION_KEY } from '@/api/queryClient'
import { formProblem } from '@/lib/formErrors'
import { cn } from '@/lib/utils'
import { useQueryClient } from '@tanstack/react-query'

const schema = z.object({ name: z.string().trim().min(1, 'This is required.') })

/** For a signed-in person with no company: make one, or wait to be added to one. */
export function CompanySetup() {
  const create = useCreateCompany()
  const client = useQueryClient()
  const [problem, setProblem] = useState<string | null>(null)
  const { register, handleSubmit, setError, formState: { errors } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { name: '' } })
  const submit = handleSubmit(async ({ name }) => {
    setProblem(null)
    try {
      await create.mutateAsync(name)
    } catch (error) {
      // 409: they are in a company already, so ask for the session again.
      if (isStatus(error, 409)) return void client.invalidateQueries({ queryKey: SESSION_KEY })
      setProblem(formProblem(error as Error, setError as UseFormSetError<FieldValues>, ['name']))
    }
  })
  return (
    <section aria-labelledby="setup" className={cn(glass, 'mx-auto grid max-w-md gap-4 p-5')}>
      <div className="grid gap-1">
        <h1 id="setup" className="text-xl font-semibold tracking-tight">You are not part of a company yet</h1>
        <p className="text-sm text-muted-foreground">Create your company here, or ask an owner or admin to add you to theirs.</p>
      </div>
      <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-3">
        <Field label="Company name" error={errors.name?.message}><Input {...register('name')} className="bg-card" autoComplete="organization" /></Field>
        {problem && <Alert variant="danger">{problem}</Alert>}
        <Button type="submit" className="justify-self-start pointer-coarse:h-11" loading={create.isPending} disabled={create.isPending}>{!create.isPending && <PlusIcon />} Create company</Button>
      </form>
    </section>
  )
}
