import { PageHeader } from '@/components/PageHeader'
import { Link } from 'react-router'
import { useReports } from '@/api/reports'
import { LoadingRows } from '@/components/list'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { glass } from '@/components/ui/floating-shell'
import { FileTextIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

export function Reports() {
  const list = useReports()
  const data = list.data
  return (
    <div>
      <PageHeader icon={<FileTextIcon />} title="Reports" />
      {list.isError && !data ? (
        <ErrorState title="Could not load reports" description={list.error.message}>
          <Button onClick={() => void list.refetch()}>Try again</Button>
        </ErrorState>
      ) : !data ? (
        <div className={cn(glass, 'overflow-hidden')}><LoadingRows label="Loading reports" /></div>
      ) : data.reports.length === 0 ? (
        <EmptyState icon={<FileTextIcon />} title="No reports" description="There are no reports for your company yet." />
      ) : (
        <div className="grid items-start gap-3 md:grid-cols-2">
          {data.groups.map((group) => (
            <section key={group.value} aria-labelledby={`group-${group.value}`} className={cn(glass, 'overflow-hidden')}>
              <h2 id={`group-${group.value}`} className="px-4 pt-4 pb-2 text-base font-semibold">{group.label}</h2>
              <ul className="divide-y border-t">
                {data.reports.filter((r) => r.group === group.value).map((r) => (
                  <li key={r.key} className="px-4 py-3">
                    <Link to={`/reports/${r.key}`} className="text-sm font-medium hover:underline pointer-coarse:inline-block pointer-coarse:py-2">{r.title}</Link>
                    <p className="text-xs text-muted-foreground">{r.blurb}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
