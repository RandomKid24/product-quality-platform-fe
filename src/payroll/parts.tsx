import type { ReactNode } from 'react'
import { PageHeader } from '@/components/ui/app-shell'
import { useCan } from '@/api/session'
import { SubNav } from '@/components/SubNav'
import { Badge } from '@/components/ui/badge'

export function PayrollHeader({ children }: { children?: ReactNode }) {
  const manager = useCan('manage_payroll')
  return (
    <>
      <PageHeader title={manager ? 'Payroll' : 'Payslips'} className="mb-3"
        actions={children} />
      {manager && (
        <SubNav label="Payroll pages" links={[
          { to: '/payroll', label: 'Pay runs' },
          { to: '/payroll/preview', label: 'Preview' },
          { to: '/payroll/profiles', label: 'Salaries' },
          { to: '/payroll/holidays', label: 'Holidays' },
          { to: '/payroll/me', label: 'My payslips' },
        ]} />
      )}
    </>
  )
}

export const LockBadge = ({ locked }: { locked: boolean }) => <Badge variant={locked ? 'success' : 'info'}>{locked ? 'Locked' : 'Open'}</Badge>
