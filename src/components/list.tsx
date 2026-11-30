import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import type { Change } from '@/lib/useListFilters'

export function LoadingRows({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="divide-y">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} aria-hidden className="grid gap-2 p-4">
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-3 w-2/5" />
        </div>
      ))}
    </div>
  )
}

/** Page size and page numbers under a list. */
export function ListPager({ params, change, data, noun }: { params: URLSearchParams; change: Change; data: { page: number; pages: number }; noun: string }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
      <Select value={params.get('per_page') ?? '20'} onValueChange={(size) => change({ per_page: size === '20' ? '' : size })}>
        <SelectTrigger aria-label={`${noun} per page`} className="w-36 bg-card"><SelectValue /></SelectTrigger>
        <SelectContent>
          {['10', '20', '50', '100'].map((size) => <SelectItem key={size} value={size}>{size} per page</SelectItem>)}
        </SelectContent>
      </Select>
      {data.pages > 1 && (
        <Pagination
          page={data.page}
          pageCount={data.pages}
          onPageChange={(page) => change({ page: page > 1 ? String(page) : '' })}
          // 44px buttons do not all fit a phone, so they wrap.
          className="max-w-full flex-wrap pointer-coarse:[&_button]:h-11 pointer-coarse:[&_button]:min-w-11"
        />
      )}
    </div>
  )
}
