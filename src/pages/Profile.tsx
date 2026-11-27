import { useRef } from 'react'
import { useConnectedApps, useProfile, useSwitches } from '@/api/profile'
import { Activity } from '@/profile/Activity'
import { Apps } from '@/profile/Apps'
import { BrowserPush } from '@/profile/BrowserPush'
import { Details } from '@/profile/Details'
import { Loaded, Panel } from '@/profile/Panel'
import { Switches } from '@/profile/Switches'

export function Profile() {
  const profile = useProfile()
  const switches = useSwitches()
  const apps = useConnectedApps()
  const appsHeading = useRef<HTMLHeadingElement>(null)

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Your profile</h1>
      <div className="grid items-start gap-3 min-[1100px]:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 gap-3">
          <Panel id="details" title="Your details">
            <Loaded query={profile} what="your profile">{(data) => <Details profile={data} />}</Loaded>
          </Panel>
          <Panel id="notifications" title="Notifications" hint="These apply in all your companies.">
            <Loaded query={switches} what="notification settings">{(data) => <Switches kinds={data.kinds} />}</Loaded>
          </Panel>
          <Panel id="push" title="This browser" hint="Get notifications even when the app is closed.">
            <BrowserPush />
          </Panel>
          <Panel id="apps" title="Connected apps" headingRef={appsHeading}>
            <Loaded query={apps} what="connected apps">
              {(data) => (
                // One tick later, so the closing confirm box has handed focus back first, however fast the server was.
                <Apps apps={data.apps} signedOut={() => setTimeout(() => appsHeading.current?.focus())} />
              )}
            </Loaded>
          </Panel>
        </div>
        {profile.data && (
          <Panel id="activity" title="Your activity">
            <Activity profile={profile.data} />
          </Panel>
        )}
      </div>
    </div>
  )
}
