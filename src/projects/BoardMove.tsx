import { useLifecycle, type ProjectCard } from '@/api/projects'
import { Modal } from '@/components/Modal'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { XIcon } from '@/components/ui/icons'
import { SkeletonText } from '@/components/ui/skeleton'
import { MoveDialog } from './MoveDialog'

/**
 * A move asked for on the board. The board does not say who may move a project, so the project is asked first.
 * Only a person who may gets the reason box; the server still checks.
 */
export function BoardMove({ project, to, onClose }: { project: ProjectCard; to: string; onClose: () => void }) {
  const life = useLifecycle(project.id)
  if (life.data?.can_work) return <MoveDialog project={life.data} to={to} onClose={onClose} />
  return (
    <Modal title={`Move ${project.name}`} onClose={onClose}>
      <div className="grid gap-4">
        {life.isError ? <Alert variant="danger">{life.error.message}</Alert>
          : !life.data ? <div role="status" aria-label="Checking the project"><SkeletonText lines={3} /></div>
          : <Alert>Only the lead, the project team, owners and admins can move this project.</Alert>}
        <Button variant="outline" className="justify-self-end pointer-coarse:h-11" onClick={onClose}><XIcon /> Close</Button>
      </div>
    </Modal>
  )
}
