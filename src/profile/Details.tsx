import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useSaveProfile, type Profile } from '@/api/profile'
import { Button } from '@/components/ui/button'
import { SaveIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { toast } from '@/components/ui/toast'
import { applyServerErrors } from '@/lib/formErrors'
import { showError } from '@/tickets/notices'

// The server decides what is allowed (an email in use, lengths); its messages go next to the fields.
const text = z.string().trim()
const schema = z.object({ first_name: text, last_name: text, email: text, discord_id: text })
type Values = z.infer<typeof schema>

const editable = (p: Profile): Values => ({ first_name: p.first_name, last_name: p.last_name, email: p.email, discord_id: p.discord_id })

export function Details({ profile }: { profile: Profile }) {
  const save = useSaveProfile()
  const { register, handleSubmit, setError, reset, formState: { errors, dirtyFields, isDirty } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: editable(profile),
  })

  // A reload in the background brings the fields up to date, but never over something being typed.
  useEffect(() => {
    if (!isDirty) reset(editable(profile))
  }, [profile, isDirty, reset])

  const submit = handleSubmit(async (values) => {
    const changed = Object.fromEntries(
      Object.entries(values).filter(([name, value]) => dirtyFields[name as keyof Values] && value !== profile[name as keyof Values]),
    )
    if (Object.keys(changed).length === 0) return reset(editable(profile))
    try {
      reset(editable(await save.mutateAsync(changed)))
      toast.success('Profile saved.')
    } catch (error) {
      if (!applyServerErrors(error as Error, setError, Object.keys(schema.shape))) showError(error as Error)
    }
  })

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-4 sm:grid-cols-2">
      <Field label="Username" hint="It cannot be changed." className="sm:col-span-2">
        <Input readOnly value={profile.username} className="bg-muted text-muted-foreground" />
      </Field>
      <Field label="First name" error={errors.first_name?.message}>
        <Input {...register('first_name')} autoComplete="given-name" className="bg-card" />
      </Field>
      <Field label="Last name" error={errors.last_name?.message}>
        <Input {...register('last_name')} autoComplete="family-name" className="bg-card" />
      </Field>
      <Field label="Email" error={errors.email?.message}>
        <Input {...register('email')} type="email" autoComplete="email" className="bg-card" />
      </Field>
      <Field label="Discord ID" error={errors.discord_id?.message}>
        <Input {...register('discord_id')} autoComplete="off" inputMode="numeric" className="bg-card" />
      </Field>
      <Button type="submit" className="justify-self-start sm:col-span-2" disabled={!isDirty || save.isPending} loading={save.isPending}>
        {!save.isPending && <SaveIcon />} Save changes
      </Button>
    </form>
  )
}
