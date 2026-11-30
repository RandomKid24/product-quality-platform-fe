import { DateInput } from '@/components/DateInput'
import { useState } from 'react'
import { useProductChange } from '@/api/products'
import { addCrunch, finishCrunch, useCrunch } from '@/api/projects'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { CheckIcon, PlusIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { formatDate } from '@/lib/format'
import { Loaded, Panel } from '@/profile/Panel'
import { showError } from '@/tickets/notices'
import { CrunchState } from './parts'

const BLANK = { feature: '', due: '', reason: '' }

function Add({ id }: { id: number }) {
  const add = useProductChange((body: typeof BLANK) => addCrunch(id, body))
  const [values, setValues] = useState(BLANK)
  const set = (key: keyof typeof BLANK) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: e.target.value }))
  return (
    <form noValidate className="grid gap-2 border-t pt-3" onSubmit={(e) => { e.preventDefault(); if (!add.isPending) add.mutate(values, { onSuccess: () => setValues(BLANK) }) }}>
      <Field label="Feature needed early"><Input value={values.feature} onChange={set('feature')} className="bg-card" autoComplete="off" /></Field>
      <Field label="Due date"><DateInput value={values.due} onChange={(due) => setValues((v) => ({ ...v, due }))} clearable /></Field>
      <Field label="Why it is needed"><Input value={values.reason} onChange={set('reason')} className="bg-card" autoComplete="off" /></Field>
      {add.error && <Alert variant="danger">{add.error.message}</Alert>}
      <Button type="submit" variant="outline" className="justify-self-start bg-card pointer-coarse:h-11" loading={add.isPending} disabled={add.isPending}>{!add.isPending && <PlusIcon />} Add Crunch item</Button>
    </form>
  )
}

export function CrunchPanel({ id }: { id: number }) {
  const crunch = useCrunch(id)
  const done = useProductChange(finishCrunch)
  return (
    <Panel id="crunch" title="Crunch" hint="Features that are needed before the project is finished.">
      <Loaded query={crunch} what="Crunch items">
        {(data) => (
          <>
            {data.results.length === 0 ? <p className="text-sm text-muted-foreground">No Crunch items.</p> : (
              <ul aria-label="Crunch items" className="divide-y">
                {data.results.map((c) => (
                  <li key={c.id} aria-label={c.feature} className="flex flex-wrap items-center gap-2 py-2">
                    <div className="min-w-0 flex-1 basis-40 [overflow-wrap:anywhere]">
                      <p className="text-sm font-medium">{c.feature}</p>
                      {c.reason && <p className="text-xs text-muted-foreground">{c.reason}</p>}
                      <p className="text-xs text-muted-foreground">Due {formatDate(c.due)}. <CrunchState item={c} />{c.done_at && ` on ${formatDate(c.done_at)}`}</p>
                    </div>
                    {data.can_work && !c.done && (
                      <Button size="sm" variant="outline" className="bg-card pointer-coarse:h-11" aria-label={`Mark ${c.feature} done`} disabled={done.isPending}
                        onClick={() => done.mutate(c.id, { onError: showError })}><CheckIcon /> Mark done</Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {data.can_work && <Add id={id} />}
          </>
        )}
      </Loaded>
    </Panel>
  )
}
