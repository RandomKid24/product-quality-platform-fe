// Development only: shows the real app shell with placeholder labels, because nobody can sign in yet.
// No API calls and no made-up responses. Delete this and preview.html once login works.
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router'
import '@fontsource-variable/inter'
import { AppShell } from '@/layout/AppShell'
import '../index.css'

const page = (
  <>
    <h1 className="mb-2 text-2xl font-semibold tracking-tight">Page title</h1>
    <p className="text-sm text-muted-foreground">Shell preview (development only). Page content goes here.</p>
  </>
)
const router = createMemoryRouter(
  [{ path: '/tickets', element: <AppShell company="Company name" user="User name">{page}</AppShell> }],
  { initialEntries: ['/tickets'] },
)

createRoot(document.getElementById('root')!).render(<RouterProvider router={router} />)
