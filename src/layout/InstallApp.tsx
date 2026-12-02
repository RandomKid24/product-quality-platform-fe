import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { DownloadIcon } from '@/components/ui/icons'
import { isInstalled, useInstallPrompt } from '@/lib/useInstall'

/**
 * "Install app" opens a popup with an "Install now" button. The button opens the browser's own install box
 * when the browser is offering it. When it is not (iPhone, Firefox, a browser that has not offered yet), the
 * popup shows the steps instead. `run` is null once the app runs installed.
 */
export function useInstallApp() {
  const [help, setHelp] = useState(false)
  const run = isInstalled() ? null : () => setHelp(true)
  const dialog = help ? <InstallHelp onClose={() => setHelp(false)} /> : null
  return { run, dialog }
}

function InstallHelp({ onClose }: { onClose: () => void }) {
  const prompt = useInstallPrompt()
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Install the app</DialogTitle>
          <DialogDescription>
            {prompt ? 'Put the CRM on your computer or phone, so it opens like an app.' : 'Your browser has not offered to install yet. Use its own menu:'}
          </DialogDescription>
        </DialogHeader>
        {prompt && (
          <Button autoFocus onClick={() => { prompt(); onClose() }}><DownloadIcon /> Install now</Button>
        )}
        <dl className="grid gap-3 text-sm">
          {steps.map(([where, how]) => (
            <div key={where}>
              <dt className="font-medium">{where}</dt>
              <dd className="text-muted-foreground">{how}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-muted-foreground">Install works on the https site, or on localhost. If you do not see it, reload the page once.</p>
      </DialogContent>
    </Dialog>
  )
}

const steps = [
  ['Chrome or Edge on a computer', 'Click the install icon at the right end of the address bar, or open the menu and choose Install page as app.'],
  ['Android Chrome', 'Open the menu and choose Install app, or Add to Home screen.'],
  ['iPhone or iPad (Safari)', 'Tap Share, then Add to Home Screen.'],
  ['Safari on a Mac', 'Open the File menu and choose Add to Dock.'],
]
