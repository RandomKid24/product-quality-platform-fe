import { useState } from 'react'
import { useAddComment, usePeople } from '@/api/tickets'
import { Button } from '@/components/ui/button'
import { MentionInput } from '@/components/ui/mention-input'
import { toast } from '@/components/ui/toast'
import { showError } from './notices'

export function CommentForm({ ticketId, product, moreToLoad }: { ticketId: number; product: number | null; moreToLoad: boolean }) {
  const [body, setBody] = useState('')
  const [writing, setWriting] = useState(false) // people are asked for only once someone starts writing
  const people = usePeople(product, writing)
  const add = useAddComment(ticketId)
  const post = () =>
    add.mutate(body, {
      onError: showError, // the text stays, and posting is never repeated by itself
      onSuccess: () => {
        setBody('')
        // Comments are oldest first, so the new one is after the ones not loaded yet.
        if (moreToLoad) toast.success('Comment added.', 'It is at the end: choose “Show more comments” to see it.')
      },
    })
  return (
    <form className="grid gap-2" onSubmit={(event) => { event.preventDefault(); post() }} onFocus={() => setWriting(true)}>
      <MentionInput
        label="Add a comment"
        value={body}
        onChange={setBody}
        // The server finds mentions by username, so that is what gets typed.
        people={(people.data ?? []).map((p) => ({ id: String(p.id), name: p.username, role: p.name }))}
      />
      <Button type="submit" size="sm" className="justify-self-start pointer-coarse:h-11" loading={add.isPending} disabled={!body.trim()}>Comment</Button>
    </form>
  )
}
