import { ThemeToggle } from '@/components/ui/theme-toggle'
import { FullPage } from './FullPage'

// The form comes when the login endpoint exists. See API_REQUESTS.md.
export function Login() {
  return (
    <FullPage>
      <div className="fixed top-4 right-4"><ThemeToggle /></div>
      <div className="grid w-full max-w-sm gap-4 rounded-xl border bg-card p-6">
        <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
        <div className="grid gap-1 rounded-md bg-secondary p-4">
          <p className="text-sm font-medium">Sign-in is not available yet</p>
          <p className="text-[13px] text-muted-foreground">
            The server does not have a sign-in service for this app yet. Use the current web app until it does.
          </p>
        </div>
      </div>
    </FullPage>
  )
}
