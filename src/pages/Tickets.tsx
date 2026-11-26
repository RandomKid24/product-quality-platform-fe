import { EmptyState } from '@/components/ui/empty-state'
import { TicketIcon } from '@/components/ui/icons'

// The list comes when GET /tickets/ exists. See API_REQUESTS.md.
export function Tickets() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Tickets</h1>
      <EmptyState
        icon={<TicketIcon />}
        title="Tickets are not available yet"
        description="The server does not have a tickets service for this app yet."
      />
    </>
  )
}
