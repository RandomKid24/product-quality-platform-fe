import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from '@/api/client'

/** Puts the server's messages on their fields. Returns false when none belongs to a field on this form. */
export function applyServerErrors<T extends FieldValues>(error: Error, setError: UseFormSetError<T>, names: string[]) {
  if (!(error instanceof ApiError) || !error.fields) return false
  const known = Object.entries(error.fields).filter(([name]) => names.includes(name))
  for (const [name, messages] of known) setError(name as Path<T>, { message: [messages].flat().join(' ') })
  return known.length > 0
}
