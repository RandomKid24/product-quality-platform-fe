import { useSession } from '@/api/session'
import { isManager } from '@/attendance/words'
import { SubNav } from '@/components/SubNav'
import { Badge } from '@/components/ui/badge'

export function PayrollHeader() {
  const manager = isManager(useSession().data?.company?.role)
  return (
    <>
      <h1 className="mb-3 text-2xl font-semibold tracking-tight">{manager ? 'Payroll' : 'Payslips'}</h1>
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
