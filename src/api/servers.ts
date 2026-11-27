import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

// Shapes as returned by the backend: apps/webapi/servers.py. Owners and admins of the current company.
export interface Server {
  id: number
  name: string
  host: string
  username: string
  connection_type: string
  has_password: boolean
  added_by: { id: number; name: string }
  created_at: string
  projects: { id: number; name: string; path: string }[]
}
export interface ServerInput { name: string; host: string; username: string; password: string }

export const useServers = () =>
  useQuery({ queryKey: ['servers'], queryFn: () => api<{ results: Server[] }>('GET', '/servers/') })

/** The password goes in and never comes back. The caller resets the mutation so it is not kept in memory. */
export function useAddServer() {
  const client = useQueryClient()
  return useMutation({
    gcTime: 0,
    mutationFn: (input: ServerInput) => api<Server>('POST', '/servers/', input, { retry: false }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['servers'] }),
  })
}
export function useDeleteServer() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api<void>('DELETE', `/servers/${id}/`),
    onSettled: () => client.invalidateQueries({ queryKey: ['servers'] }),
  })
}
