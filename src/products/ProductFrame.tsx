import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { isStatus } from '@/api/client'
import { useProduct, type ProductDetail } from '@/api/products'
import { SubNav } from '@/components/SubNav'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { BoxIcon, ChevronLeftIcon } from '@/components/ui/icons'
import { SkeletonText } from '@/components/ui/skeleton'
import { Health } from './Health'

export const Missing = () => <EmptyState icon={<BoxIcon />} title="Product not found" description="It does not exist, or you do not have access to it." />

function Loaded({ id, children }: { id: number; children: (product: ProductDetail) => ReactNode }) {
  const product = useProduct(id)
  if (isStatus(product.error, 404)) return <Missing />
  const p = product.data
  if (!p) {
    return product.isError ? (
      <ErrorState title="Could not load this product" description={product.error.message}>
        <Button onClick={() => void product.refetch()}>Try again</Button>
      </ErrorState>
    ) : <div role="status" aria-label="Loading product"><SkeletonText lines={6} /></div>
  }
  const at = `/products/${p.id}`
  const tabs = [
    { to: at, label: 'Overview' },
    { to: `${at}/project`, label: 'Project' },
    { to: `${at}/dashboard`, label: 'Dashboard' },
    { to: `${at}/surveys`, label: 'Surveys' },
    { to: `${at}/automation`, label: 'Automation' },
    { to: `${at}/api-docs`, label: 'API help' },
    ...(p.permissions.can_manage ? [{ to: `${at}/access`, label: 'Access and hosting' }] : []),
    ...(p.permissions.can_manage_keys ? [{ to: `${at}/keys`, label: 'API keys' }] : []),
  ]
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere]">{p.name}</h1>
        <span className="font-mono text-sm text-muted-foreground">{p.key}</span>
        <Health value={p.health} />
      </div>
      <SubNav label="Product pages" links={tabs} />
      {children(p)}
    </>
  )
}

/** The name and tabs that every page of one product shares. */
export function ProductFrame({ children }: { children: (product: ProductDetail) => ReactNode }) {
  const { id = '' } = useParams()
  return (
    <div className="mx-auto max-w-5xl">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2"><Link to="/products"><ChevronLeftIcon /> Back to products</Link></Button>
      {/^\d{1,15}$/.test(id) ? <Loaded key={id} id={Number(id)}>{children}</Loaded> : <Missing />}
    </div>
  )
}
