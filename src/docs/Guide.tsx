import { useState } from 'react'
import type { SdkGuide } from '@/api/docs'
import { glass } from '@/components/ui/floating-shell'
import { cn } from '@/lib/utils'
import { Code } from './Code'
import { Pick } from './Pick'

/** How to add the SDK, one framework at a time. Every word and line of code is the server's. */
export function Guide({ guide }: { guide: SdkGuide }) {
  const [key, setKey] = useState(guide.sdk_guide[0]?.key)
  const framework = guide.sdk_guide.find((f) => f.key === key) ?? guide.sdk_guide[0]
  return (
    <section aria-labelledby="sdk-title" className={cn(glass, 'grid min-w-0 grid-cols-1 gap-3 p-4 nav:p-5')}>
      <h2 id="sdk-title" className="text-base font-semibold">Add the SDK</h2>
      <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">Server address: <span className="font-mono">{guide.base_url}</span></p>
      {!framework ? <p className="text-sm text-muted-foreground">No guide is available.</p> : (
        <>
          <Pick label="Framework" value={framework.key} options={guide.sdk_guide.map((f) => ({ value: f.key, label: f.label }))} onChange={setKey} />
          {framework.install && <><h3 className="text-sm font-semibold">Install</h3><Code code={framework.install} label={`Install for ${framework.label}`} /></>}
          {framework.steps.map((step, i) => (
            <div key={i} className="grid min-w-0 grid-cols-1 gap-1.5">
              <h3 className="text-sm font-semibold [overflow-wrap:anywhere]">{step.title}</h3>
              <Code code={step.code} label={step.title} />
            </div>
          ))}
          {guide.sdk_check && <><h3 className="text-sm font-semibold">Check that it works</h3><Code code={guide.sdk_check} label="Check that it works" /></>}
        </>
      )}
    </section>
  )
}
