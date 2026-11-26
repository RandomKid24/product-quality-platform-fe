import { toast } from '@/components/ui/toast'

/** A saved change can come with a sentence the person has to read. It stays until dismissed. */
export function showWarning({ warning }: { warning: string | null }) {
  if (warning) toast.info(warning, undefined, { duration: 0 })
}

export const showError = (error: Error) => toast.error(error.message, undefined, { duration: 8000 })
