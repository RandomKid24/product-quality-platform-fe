import { Link } from 'react-router'
import { PageHeader } from '@/components/ui/app-shell'
import { SubNav } from '@/components/SubNav'
import { Button } from '@/components/ui/button'
import { PlusIcon } from '@/components/ui/icons'

export function LeadsHeader() {
  return (
    <>
      <PageHeader title="Leads" className="mb-3"
        actions={<><Button asChild className="pointer-coarse:h-11"><Link to="/leads/new"><PlusIcon /> Add lead</Link></Button></>} />
      <SubNav label="Lead views" links={[{ to: '/leads', label: 'Board' }, { to: '/leads/website', label: 'Website submissions' }]} />
    </>
  )
}
