import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

// Beforth Retail licence keys, for the main company's admins. Shapes: apps/webapi/licensing.py (GET /api/web/v1/schema/).

export interface Licence {
  id: number
  customer: string
  /** XXXX-XXXX-XXXX-XXXX, from the app's licence screen. */
  machine: string
  issued_on: string
  expires_on: string
  days: number
  note: string
  /** Paste it into the app as one piece. It only works on that one PC. */
  key: string
  issued_by: { id: number; name: string } | null
  created_at: string
}
export interface LicenceList {
  /** False until the server has its signing key, so nothing can be issued yet. */
  configured: boolean
  licences: Licence[]
}
export interface LicenceInput { customer: string; machine: string; days: number; note: string }
export interface LicenceCheck {
  valid: boolean
  message: string
  customer: string
  machine: string
  issued_on: string | null
  expires_on: string | null
  days_left: number
}

export const useLicences = () => useQuery({ queryKey: ['licences'], queryFn: () => api<LicenceList>('GET', '/licences/') })

export function useIssueLicence() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: LicenceInput) => api<Licence>('POST', '/licences/', body, { retry: false }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['licences'] }),
  })
}

export const useCheckLicence = () =>
  useMutation({ mutationFn: (body: { key: string; machine: string }) => api<LicenceCheck>('POST', '/licences/check/', body, { retry: false }) })
