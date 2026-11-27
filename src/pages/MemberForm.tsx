import { zodResolver } from '@hookform/resolvers/zod'
import type { ReactNode } from 'react'
import { Controller, useForm, type Control, type FieldValues, type Path } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { z } from 'zod'
import { isStatus } from '@/api/client'
import { useAddMember, useEditMember, useMember, type Member, type MemberChanges } from '@/api/team'
import { useMeta } from '@/api/tickets'
import { SelectField } from '@/components/SelectField'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { CheckIcon, ChevronLeftIcon, PlusIcon, UsersIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'
import { SkeletonText } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { applyServerErrors } from '@/lib/formErrors'
import { cn } from '@/lib/utils'
import { showError } from '@/tickets/notices'
import { MissingMember } from './MemberDetail'

const FORM = `${glass} grid gap-4 p-4 sm:p-6`
const name = z.string().trim().max(150, 'Use at most 150 characters.')
const email = z.string().trim().min(1, 'Enter an email address.')

const adding = z.object({
  username: z.string().trim().min(1, 'Enter a username.').max(150, 'Use at most 150 characters.'),
  email,
  password: z.string().min(1, 'Enter a password.'),
  first_name: name,
  last_name: name,
  role: z.string(),
})
const editing = z.object({
  first_name: name, last_name: name, email, discord_id: z.string().trim().max(64, 'Use at most 64 characters.'),
  role: z.string(), is_leave_approver: z.boolean(), late_exempt: z.boolean(),
})

/** Every role the server knows but owner, which cannot be given. */
const useRoles = () => (useMeta().data?.roles ?? []).filter((r) => r.value !== 'owner')

function Page({ title, back, backLabel, children }: { title: string; back: string; backLabel: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to={back}><ChevronLeftIcon /> {backLabel}</Link></Button>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{title}</h1>
      {children}
    </div>
  )
}

function Tick<T extends FieldValues>({ control, name, label, hint }: { control: Control<T>; name: Path<T>; label: string; hint: string }) {
  return (
    <Controller control={control} name={name} render={({ field }) => (
      <div className="grid gap-0.5">
        <label className="flex min-h-8 items-center gap-2 text-sm pointer-coarse:min-h-11">
          <Checkbox checked={field.value} onCheckedChange={(on) => field.onChange(on === true)} aria-describedby={`${name}-hint`} /> {label}
        </label>
        <p id={`${name}-hint`} className="pl-6 text-xs text-muted-foreground">{hint}</p>
      </div>
    )} />
  )
}

export function NewMember() {
  const navigate = useNavigate()
  const roles = useRoles()
  const add = useAddMember()
  const { register, control, handleSubmit, setError, setValue, formState: { errors } } = useForm<z.infer<typeof adding>>({
    resolver: zodResolver(adding),
    defaultValues: { username: '', email: '', password: '', first_name: '', last_name: '', role: 'developer' },
  })
  const submit = handleSubmit(async (values) => {
    try {
      const member = await add.mutateAsync(values)
      setValue('password', '')
      add.reset() // drops the sent password from memory
      toast.success('Member added. They can sign in now.')
      await navigate(`/team/${member.id}`, { replace: true })
    } catch (error) {
      if (!applyServerErrors(error as Error, setError, Object.keys(adding.shape))) showError(error as Error)
    }
  })
  return (
    <Page title="Add member" back="/team" backLabel="Back to the team">
      <form noValidate onSubmit={(e) => void submit(e)} className={FORM}>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <Field label="First name" error={errors.first_name?.message}><Input {...register('first_name')} autoComplete="off" className="bg-card" /></Field>
          <Field label="Last name" error={errors.last_name?.message}><Input {...register('last_name')} autoComplete="off" className="bg-card" /></Field>
          <Field label="Username" error={errors.username?.message}><Input {...register('username')} autoComplete="off" autoCapitalize="none" spellCheck={false} className="bg-card" /></Field>
          <Field label="Email" error={errors.email?.message}><Input {...register('email')} type="email" autoComplete="off" className="bg-card" /></Field>
        </div>
        <Field label="Password" error={errors.password?.message} hint="Note it down and give it to them yourself. It cannot be reset or changed here.">
          <PasswordInput {...register('password')} autoComplete="new-password" className="[&_input]:bg-card" />
        </Field>
        <SelectField control={control} name="role" label="Role" options={roles} error={errors.role?.message} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={add.isPending} disabled={add.isPending} className="pointer-coarse:h-11">{!add.isPending && <PlusIcon />} Add member</Button>
          <Button asChild variant="ghost" className="pointer-coarse:h-11"><Link to="/team">Cancel</Link></Button>
        </div>
      </form>
    </Page>
  )
}

function EditForm({ member }: { member: Member }) {
  const navigate = useNavigate()
  const roles = useRoles()
  const save = useEditMember(member.id)
  const back = `/team/${member.id}`
  const { register, control, handleSubmit, setError, formState: { errors, dirtyFields } } = useForm<z.infer<typeof editing>>({
    resolver: zodResolver(editing),
    defaultValues: {
      first_name: member.first_name, last_name: member.last_name, email: member.email ?? '', discord_id: member.discord_id ?? '',
      role: member.role, is_leave_approver: member.is_leave_approver, late_exempt: member.late_exempt,
    },
  })
  const submit = handleSubmit(async (values) => {
    const changed = Object.fromEntries(Object.entries(values).filter(([key]) => dirtyFields[key as keyof typeof values])) as MemberChanges
    if (Object.keys(changed).length === 0) return void navigate(back, { replace: true })
    try {
      await save.mutateAsync(changed)
      toast.success('Changes saved.')
      await navigate(back, { replace: true })
    } catch (error) {
      if (!applyServerErrors(error as Error, setError, Object.keys(editing.shape))) showError(error as Error)
    }
  })
  return (
    <form noValidate onSubmit={(e) => void submit(e)} className={FORM}>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Field label="First name" error={errors.first_name?.message}><Input {...register('first_name')} autoComplete="off" className="bg-card" /></Field>
        <Field label="Last name" error={errors.last_name?.message}><Input {...register('last_name')} autoComplete="off" className="bg-card" /></Field>
        <Field label="Email" error={errors.email?.message}><Input {...register('email')} type="email" autoComplete="off" className="bg-card" /></Field>
        <Field label="Discord ID" error={errors.discord_id?.message}><Input {...register('discord_id')} autoComplete="off" className="bg-card" /></Field>
      </div>
      <SelectField control={control} name="role" label="Role" options={roles} error={errors.role?.message} />
      <Tick control={control} name="is_leave_approver" label="Can approve leave" hint="Owners and admins can always approve leave." />
      <Tick control={control} name="late_exempt" label="Never marked late" hint="Lateness is not counted for this person." />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={save.isPending} disabled={save.isPending} className="pointer-coarse:h-11">{!save.isPending && <CheckIcon />} Save changes</Button>
        <Button asChild variant="ghost" className="pointer-coarse:h-11"><Link to={back}>Cancel</Link></Button>
      </div>
    </form>
  )
}

function Edit({ id }: { id: number }) {
  const page = useMember(id)
  const member = page.data?.member
  if (isStatus(page.error, 404)) return <MissingMember />
  return (
    <Page title={member ? `Edit ${member.name}` : 'Edit member'} back={`/team/${id}`} backLabel="Back to their page">
      {member ? (
        member.can_edit ? <EditForm member={member} /> : <EmptyState icon={<UsersIcon />} title="You cannot edit this person" description="Only owners and admins can edit people, and the owner's account is changed on their own profile." />
      ) : page.isError ? (
        <ErrorState title="Could not load this person" description={page.error.message}>
          <Button onClick={() => void page.refetch()}>Try again</Button>
        </ErrorState>
      ) : (
        <div role="status" aria-label="Loading person" className={cn(glass, 'p-4')}><SkeletonText lines={6} /></div>
      )}
    </Page>
  )
}

export function EditMember() {
  const { id = '' } = useParams()
  return /^\d{1,15}$/.test(id) ? <Edit key={id} id={Number(id)} /> : <MissingMember />
}
