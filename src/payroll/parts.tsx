import { PageHeader } from '@/components/PageHeader'
import { WalletIcon } from '@/components/ui/icons'
import { useCan } from '@/api/session'
import { SubNav } from '@/components/SubNav'
import { Badge } from '@/components/ui/badge'

export function PayrollHeader() {
  const manager = useCan('manage_payroll')
  return (
    <>
      <PageHeader icon={<WalletIcon />} title={manager ? 'Payroll' : 'Payslips'} className="mb-3" />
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
