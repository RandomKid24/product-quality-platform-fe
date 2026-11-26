import { zodResolver } from '@hookform/resolvers/zod'
import { skipToken, useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation } from 'react-router'
import { z } from 'zod'
import { ApiError, isStatus } from '@/api/client'
import { NOTICE_KEY } from '@/api/queryClient'
import { useLogin, useSession, type LoginDetails } from '@/api/session'
import { Loading, SessionProblem } from '@/app/SessionStatus'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { LogInIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'
import { LoginLayout } from './LoginLayout'

// The server trims both values itself, so they are sent as typed.
const schema = z.object({
  username: z.string().refine((v) => v.trim() !== '', 'Enter your email or username.'),
  password: z.string().refine((v) => v.trim() !== '', 'Enter your password.'),
})

export function Login() {
  // Asking for the session also sets the CSRF cookie that signing in needs.
  const session = useSession()
  const notice = useQuery<string>({ queryKey: NOTICE_KEY, queryFn: skipToken }).data
  const state = useLocation().state as { from?: string } | null
  const login = useLogin()
  const { register, handleSubmit, setError, formState } = useForm<LoginDetails>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' },
  })

  const signedOut = isStatus(session.error, 401)
  if (session.data && !signedOut) return <Navigate to={state?.from ?? '/'} replace />
  if (session.error && !signedOut) return <SessionProblem error={session.error} retry={() => void session.refetch()} />
  if (!session.error) return <Loading />

  const submit = handleSubmit((details) =>
    login.mutate(details, {
      onError: (error) => {
        if (!(error instanceof ApiError)) return
        for (const name of ['username', 'password'] as const) {
          const message = error.fields?.[name]?.join(' ')
          if (message) setError(name, { message }, { shouldFocus: true })
        }
      },
    }),
  )
  const message = login.error?.message ?? notice

  return (
    <LoginLayout>
      <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4 [--control-h:2.75rem] [&_input]:bg-card">
        <div className="mb-2 grid gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="text-sm text-muted-foreground">Use the same login as the current web app.</p>
        </div>
        {message ? <Alert variant="danger">{message}</Alert> : null}
        <Field label="Email or username" error={formState.errors.username?.message}>
          <Input autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus {...register('username')} />
        </Field>
        <Field label="Password" error={formState.errors.password?.message}>
          <PasswordInput autoComplete="current-password" {...register('password')} />
        </Field>
        <Button type="submit" loading={login.isPending}>
          {login.isPending ? null : <LogInIcon />} Sign in
        </Button>
      </form>
    </LoginLayout>
  )
}
