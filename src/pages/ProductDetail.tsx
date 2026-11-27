import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { deleteProduct, useRefreshProducts, type ProductDetail as Product } from '@/api/products'
import { useMeta } from '@/api/tickets'
import { AlertDialog } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { glass } from '@/components/ui/floating-shell'
import { EditIcon, TrashIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/toast'
import { formatDate } from '@/lib/format'
import { useRole } from '@/lib/useRole'
import { cn } from '@/lib/utils'
import { Counts } from '@/products/Counts'
import { ProductFrame } from '@/products/ProductFrame'
import { Milestones, Versions } from '@/products/Releases'
import { showError } from '@/tickets/notices'

const sentence = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

function Manage({ product }: { product: Product }) {
  const [asking, setAsking] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const navigate = useNavigate()
  const client = useQueryClient()
  const refresh = useRefreshProducts()
  const remove = async () => {
    setDeleting(true)
    try {
      await deleteProduct(product.id)
    } catch (error) {
      setDeleting(false)
      return showError(error as Error)
    }
    // Leave first: dropping the product's data while its page is up would ask for it again.
    await navigate('/products', { replace: true })
    client.removeQueries({ queryKey: ['product', product.id] })
    client.removeQueries({ queryKey: ['project', product.id] })
    client.removeQueries({ queryKey: ['dashboard', product.id] })
    toast.success('Product deleted.')
    void refresh()
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild variant="outline" className="bg-card pointer-coarse:h-11"><Link to={`/products/${product.id}/edit`}><EditIcon /> Edit product</Link></Button>
      <Button variant="ghost" className="pointer-coarse:h-11" loading={deleting} disabled={deleting} onClick={() => setAsking(true)}>{!deleting && <TrashIcon />} Delete product</Button>
      <AlertDialog open={asking} onOpenChange={setAsking} title={`Delete ${product.name}?`} destructive confirmLabel="Delete product"
        description="Everything that belongs to this product is deleted with it. This cannot be undone." onConfirm={() => void remove()} />
    </div>
  )
}

function Overview({ product: p }: { product: Product }) {
  const { manager } = useRole()
  const stages = useMeta().data?.project_stages
  const stage = stages?.find((s) => s.value === p.stage)?.label
  return (
    <div className="grid gap-3">
      <section aria-label="About" className={cn(glass, 'grid min-w-0 gap-3 p-4 nav:p-5')}>
        {p.description && <p className="text-sm whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">{p.description}</p>}
        <Counts product={p} />
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {p.lead && <Fact label="Lead">{p.lead.name}</Fact>}
          {stage && <Fact label="Project phase">{stage}</Fact>}
          <Fact label="Default environment">{sentence(p.default_environment)}</Fact>
          {p.start_date && <Fact label="Start date">{formatDate(p.start_date)}</Fact>}
          {p.end_date && <Fact label="End date">{formatDate(p.end_date)}</Fact>}
          <Fact label="Average survey score">{p.avg_score === null ? 'No scores yet' : p.avg_score.toFixed(1)}</Fact>
          <Fact label="Surveys">{p.survey_count}</Fact>
          <Fact label="Automation rules">{p.rule_count}</Fact>
        </dl>
        {manager && <Manage product={p} />}
      </section>
      <div className="grid items-start gap-3 md:grid-cols-2">
        <Versions product={p} />
        <Milestones product={p} />
      </div>
    </div>
  )
}

export function ProductDetail() {
  return <ProductFrame>{(product) => <Overview product={product} />}</ProductFrame>
}
