import { useState } from 'react'
import { usePunch, type AttendanceRecord, type MyAttendance } from '@/api/attendance'
import { toast } from '@/components/ui/toast'
import { showError } from '@/tickets/notices'

/** Checking in is one press. Checking out asks first, then shows a receipt from the saved record. */
export function usePunchFlow(data?: MyAttendance) {
  const punch = usePunch()
  const [notes, setNotes] = useState('')
  const [noting, setNoting] = useState(false)
  /** The check-out box: asking, or showing the day the server saved. */
  const [leaving, setLeaving] = useState<{ done: AttendanceRecord | null } | null>(null)
  const today = data?.today
  const inNow = !!today?.check_in
  const over = !!today?.check_out
  const send = () => {
    if (punch.isPending) return
    punch.mutate(notes.trim(), {
      // The server says what happened, including when nothing did.
      onSuccess: (done) => {
        const happened = done.action === 'checked_in' || done.action === 'checked_out'
        if (happened) {
          toast.success(done.message)
          setNotes('')
        } else toast.info(done.message)
        // Only a real check-out gets the receipt; anything else closes the box.
        setLeaving((box) => (box && done.action === 'checked_out' ? { done: done.today } : null))
      },
      onError: (error) => {
        setLeaving(null)
        showError(error)
      },
    })
  }
  const press = () => { if (inNow) setLeaving({ done: null }); else send() }
  return { punch, notes, setNotes, noting, setNoting, leaving, setLeaving, send, press, inNow, over, action: !!data?.can_punch && !over }
}
