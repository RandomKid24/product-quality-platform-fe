import { useState } from 'react'
import { Link } from 'react-router'
import { useApiDocs, type ApiDocs, type DocEndpoint } from '@/api/docs'
import { useApiKeys } from '@/api/products'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { SkeletonText } from '@/components/ui/skeleton'
import { Code } from '@/docs/Code'
import { Guide } from '@/docs/Guide'
import { Pick } from '@/docs/Pick'
import { ProductFrame } from '@/products/ProductFrame'
import { cn } from '@/lib/utils'

const PANEL = cn(glass, 'grid min-w-0 grid-cols-1 gap-3 p-4 nav:p-5')

function Endpoint({ endpoint }: { endpoint: DocEndpoint }) {
  const languages = Object.keys(endpoint.snippets)
  const [language, setLanguage] = useState(languages[0] ?? '')
  const id = `endpoint-${endpoint.key}`
  return (
    <section aria-labelledby={id} className={PANEL}>
      <h2 id={id} className="text-base font-semibold [overflow-wrap:anywhere]">{endpoint.title}</h2>
      <p className="flex flex-wrap items-center gap-2 text-sm"><Badge variant="info">{endpoint.method}</Badge><span className="font-mono [overflow-wrap:anywhere]">{endpoint.path}</span></p>
      <p className="text-sm [overflow-wrap:anywhere]">{endpoint.summary}</p>
      {endpoint.notes.map((note, i) => <p key={i} className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{note}</p>)}
      {endpoint.fields.length > 0 && (
        <ul aria-label={`Fields of ${endpoint.title}`} className="divide-y rounded-lg border">
          {endpoint.fields.map((field) => (
            <li key={field.name} className="grid gap-0.5 p-3 text-sm">
              <p className="flex flex-wrap gap-x-2"><span className="font-mono font-semibold [overflow-wrap:anywhere]">{field.name}</span><span className="text-muted-foreground">{field.type}, {field.required ? 'required' : 'optional'}{field.limits && `, ${field.limits}`}</span></p>
              {field.note && <p className="text-muted-foreground [overflow-wrap:anywhere]">{field.note}</p>}
            </li>
          ))}
        </ul>
      )}
      {languages.length > 0 && (
        <>
          <Pick label={`Language for ${endpoint.title}`} value={language} options={languages.map((l) => ({ value: l, label: l }))} onChange={setLanguage} />
          <Code code={endpoint.snippets[language] ?? ''} label={`${endpoint.title} in ${language}`} />
        </>
      )}
      {endpoint.response && <><h3 className="text-sm font-semibold">Answer</h3><Code code={endpoint.response} label={`Answer from ${endpoint.title}`} /></>}
    </section>
  )
}

/** Asked for only when the server says this person manages keys. Names and states, never a key itself. */
function Keys({ product }: { product: number }) {
  const keys = useApiKeys(product)
  return (
    <section aria-labelledby="doc-keys" className={PANEL}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="doc-keys" className="text-base font-semibold">Your API keys</h2>
        <Link to={`/products/${product}/keys`} className="text-sm text-primary underline pointer-coarse:py-2">Manage keys</Link>
      </div>
      {keys.isError ? <p role="alert" className="text-sm text-destructive">{keys.error.message}</p>
        : !keys.data ? <SkeletonText lines={2} />
        : keys.data.results.length === 0 ? <p className="text-sm text-muted-foreground">No keys yet.</p>
        : (
          <ul className="divide-y rounded-lg border">
            {keys.data.results.map((key) => (
              <li key={key.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 text-sm">
                <span className="font-medium [overflow-wrap:anywhere]">{key.name}</span>
                <span className="font-mono text-muted-foreground">{key.prefix}…</span>
                <Badge variant={key.state === 'active' ? 'success' : 'outline'}>{key.state}</Badge>
              </li>
            ))}
          </ul>
        )}
    </section>
  )
}

function Docs({ product, docs }: { product: number; docs: ApiDocs }) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      <p className="text-sm [overflow-wrap:anywhere]">Send requests to <span className="font-mono">{docs.base_url}</span></p>
      {docs.can_manage_keys && <Keys product={product} />}
      {docs.endpoints.map((endpoint) => <Endpoint key={endpoint.key} endpoint={endpoint} />)}
      {docs.error_codes.length > 0 && (
        <section aria-labelledby="doc-errors" className={PANEL}>
          <h2 id="doc-errors" className="text-base font-semibold">Error codes</h2>
          <dl className="divide-y rounded-lg border">
            {docs.error_codes.map((e) => (
              <div key={e.code} className="grid gap-1 p-3 text-sm sm:grid-cols-[6rem_1fr]"><dt className="font-mono font-semibold">{e.code}</dt><dd className="[overflow-wrap:anywhere]">{e.text}</dd></div>
            ))}
          </dl>
        </section>
      )}
      <Guide guide={docs} />
    </div>
  )
}

function Page({ product }: { product: number }) {
  const docs = useApiDocs(product)
  if (docs.data) return <Docs product={product} docs={docs.data} />
  return docs.isError
    ? <ErrorState title="Could not load the API help" description={docs.error.message}><Button onClick={() => void docs.refetch()}>Try again</Button></ErrorState>
    : <div role="status" aria-label="Loading API help"><SkeletonText lines={8} /></div>
}

export const ProductApiDocs = () => <ProductFrame>{(product) => <Page product={product.id} />}</ProductFrame>
