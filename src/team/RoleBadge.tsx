import { labelOf, type Option } from '@/api/tickets'
import type { Member } from '@/api/team'
import { Badge } from '@/components/ui/badge'

export function MemberTags({ member, roles }: { member: Member; roles?: Option[] }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <Badge className="rounded-sm bg-card text-xs">{labelOf(roles, member.role)}</Badge>
      {member.is_leave_approver && <Badge className="rounded-sm bg-card text-xs text-muted-foreground">Approves leave</Badge>}
      {member.late_exempt && <Badge className="rounded-sm bg-card text-xs text-muted-foreground">Never marked late</Badge>}
    </span>
  )
}
