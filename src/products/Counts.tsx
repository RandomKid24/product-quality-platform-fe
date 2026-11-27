import { Link } from 'react-router'
import type { ProductItem } from '@/api/products'

const many = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`
const LINK = 'underline-offset-2 underline hover:text-foreground pointer-coarse:inline-block pointer-coarse:py-2'

/** The open counts, each one a way to the list behind it. */
export function Counts({ product }: { product: ProductItem }) {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      <Link to={`/errors?product=${product.id}`} className={LINK}>{many(product.open_errors, 'open error')}</Link>
      <Link to={`/tickets?product=${product.id}`} className={LINK}>{many(product.open_tickets, 'open ticket')}</Link>
      {product.stale_tickets > 0 && <span className="text-muted-foreground">{product.stale_tickets} untouched for 7 days</span>}
    </p>
  )
}
