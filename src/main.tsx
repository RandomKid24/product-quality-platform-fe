import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import '@fontsource-variable/onest'
import '@fontsource-variable/jetbrains-mono'
import { App } from '@/app/App'
import { routes } from '@/app/routes'
import './index.css'
import '@/lib/useInstall'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App router={createBrowserRouter(routes)} />
  </StrictMode>,
)

// The worker only shows push notifications and caches nothing. Registering it at start is what lets browsers offer to install the app.
if ('serviceWorker' in navigator) window.addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => {}))
