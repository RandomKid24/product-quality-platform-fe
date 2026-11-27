import { useState } from 'react'
import { Input } from '@/components/ui/input'

/** Keeps what is being typed, and passes it on only once it is a whole date (or month) with a four-digit year. */
export function DateBox({ label, value, onDone, type = 'date' }: { label: string; value: string; onDone: (value: string) => void; type?: 'date' | 'month' }) {
  const [typed, setTyped] = useState(value)
  const [shown, setShown] = useState(value)
  // The address changed underneath (back button): show what it says.
  if (value !== shown) {
    setShown(value)
    setTyped(value)
  }
  return (
    <label className="grid gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <Input type={type} className="w-44 bg-card pointer-coarse:h-11" value={typed}
        onChange={(e) => {
          setTyped(e.target.value)
          if (/^(19|20)\d\d-/.test(e.target.value)) onDone(e.target.value)
        }}
        onBlur={() => !typed && setTyped(value)} />
    </label>
  )
}
