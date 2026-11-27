import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useThenRefreshBell } from './inbox'
import { api, isStatus } from './client'
import type { Named, Option } from './tickets'

export interface Lead {
  id: number
  full_name: string
  email: string
  phone: string
  company_name: string
  industry: string
  need: string
  /** May be typed by a stranger on the website: plain text only. */
  details: string
  /** A website form post not yet made into a lead. */
  is_submission: boolean
  status: string
  quoted_amount: string | null
  won_amount: string | null
  /** The project made from this lead. */
  product: Named | null
  converted_at: string | null
  created_at: string
}
export interface LeadColumn { value: string; label: string; count: number; /** Money; only Quotation sent and Won have one. */ total: string | null }
export interface LeadBoard { columns: LeadColumn[]; leads: Lead[] }
export interface LeadLog {
  id: number
  kind: string
  title: string
  text: string
  from_status: string
  to_status: string
  amount: string | null
  author: Named | null
  created_at: string
}
export interface LeadDetail { lead: Lead; logs: LeadLog[]; log_kinds: Option[] }
export interface Submissions { results: Lead[]; /** Secret: never store or log it. */ webhook_url: string; count: number; page: number; pages: number }
export interface NewLead { full_name: string; details: string; company_name: string; industry: string; email: string; phone: string }
export interface Move { status: string; reason: string; amount?: string }

// The two list reads mark lead notifications read on the server.
export function useLeadBoard() {
  return useQuery({ queryKey: ['leads', 'board'], queryFn: useThenRefreshBell<LeadBoard>('/leads/') })
}

export function useSubmissions(query: string) {
  return useQuery({
    queryKey: ['leads', 'website', query],
    queryFn: useThenRefreshBell<Submissions>(`/leads/website/${query}`),
    gcTime: 0, // holds the secret address: dropped as soon as the screen is left
  })
}

export const useLead = (id: number) =>
  useQuery({
    queryKey: ['lead', id],
    queryFn: () => api<LeadDetail>('GET', `/leads/${id}/`),
    refetchOnWindowFocus: (query) => !isStatus(query.state.error, 404),
  })

/** Reload after every change, failed ones too: a conflict means what is on screen is out of date. */
function useReload() {
  const client = useQueryClient()
  return (id?: number) =>
    Promise.all([['leads'], ...(id === undefined ? [] : [['lead', id]])].map((queryKey) => client.invalidateQueries({ queryKey })))
}

export function useCreateLead() {
  const reload = useReload()
  return useMutation({ mutationFn: (body: NewLead) => api<Lead>('POST', '/leads/', body), onSuccess: () => void reload() })
}

export function useMoveLead() {
  const reload = useReload()
  return useMutation({
    mutationFn: ({ id, ...body }: Move & { id: number }) => api<Lead>('POST', `/leads/${id}/status/`, body),
    onSettled: (_data, _error, { id }) => reload(id),
  })
}

export function useAddLog(id: number) {
  const client = useQueryClient()
  const reload = useReload()
  return useMutation({
    mutationFn: (body: { kind: string; title: string; text: string }) => api<LeadDetail>('POST', `/leads/${id}/log/`, body),
    onSuccess: (detail) => client.setQueryData(['lead', id], detail),
    onError: () => void reload(id),
  })
}

export function useLeadAction(action: 'convert' | 'promote') {
  const reload = useReload()
  return useMutation({
    mutationFn: (id: number) => api<Lead>('POST', `/leads/${id}/${action}/`),
    onSettled: (_data, _error, id) => reload(id),
  })
}

export const useDeleteLead = () => useMutation({ mutationFn: (id: number) => api<void>('DELETE', `/leads/${id}/`) })

/** Forget a deleted lead. Call after leaving its page, so it is not asked for again. */
export function useForgetLead() {
  const client = useQueryClient()
  return (id: number) => {
    client.removeQueries({ queryKey: ['lead', id] })
    void client.invalidateQueries({ queryKey: ['leads'] })
  }
}

export function useRotateWebhook() {
  const reload = useReload()
  return useMutation({ mutationFn: () => api<{ webhook_url: string }>('POST', '/leads/rotate/'), onSettled: () => reload(), gcTime: 0 })
}
