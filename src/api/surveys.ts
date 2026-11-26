import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, isStatus } from './client'
import type { Named } from './tickets'

export interface Survey {
  id: number
  name: string
  description: string
  survey_type: string
  status: string
  product: Named
  created_by: Named | null
  created_at: string
  response_count: number
  /** The page customers answer on, made by the server. null unless the survey is active. */
  public_url: string | null
}
export interface SurveyList { results: Survey[]; count: number; page: number; pages: number }
/** Typed by the public: plain text only. */
export interface SurveyAnswer { id: number; score: number; score_label: string; comment: string; contact_name: string; contact_email: string; created_at: string }
export interface SurveyDetail {
  survey: Survey
  average: number | null
  /** -100 to 100. null unless an NPS survey with answers. */
  nps: number | null
  distribution: { score: number; count: number }[]
  /** The newest 50. */
  responses: SurveyAnswer[]
}
export interface Hub {
  products: { product: Named; survey_count: number; response_count: number; average: number | null }[]
  total_responses: number
  average: number | null
  active_surveys: Survey[]
  /** Records are newest first, at most 30; score is -1 to 1. */
  sentiment: { product: Named; records: { date: string; score: number; source: string }[] }[]
}
export interface NewSurvey { name: string; description: string; survey_type: string; status: string; product: number }

export const SURVEY_PARAMS = ['q', 'status', 'type', 'sort', 'page', 'per_page'] as const
export const SURVEY_FILTER_KEYS = ['q', 'status', 'type']

export const useSurveys = (query: string) =>
  useQuery({ queryKey: ['surveys', query], queryFn: () => api<SurveyList>('GET', `/feedback/${query}`), placeholderData: keepPreviousData })

export const useSurvey = (id: number) =>
  useQuery({
    queryKey: ['survey', id],
    queryFn: () => api<SurveyDetail>('GET', `/feedback/${id}/`),
    refetchOnWindowFocus: (query) => !isStatus(query.state.error, 404),
  })

export const useHub = () => useQuery({ queryKey: ['survey-hub'], queryFn: () => api<Hub>('GET', '/feedback/cs-hub/') })

export function useCreateSurvey() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (survey: NewSurvey) => api<Survey>('POST', '/feedback/', survey),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['surveys'] })
      void client.invalidateQueries({ queryKey: ['survey-hub'] })
    },
  })
}

/** Reloads after a failure too: a conflict means what is on screen is out of date. */
export function useSurveyStatus(id: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (status: string) => api<Survey>('POST', `/feedback/${id}/status/`, { status }),
    onSettled: () =>
      Promise.all([['survey', id], ['surveys'], ['survey-hub']].map((queryKey) => client.invalidateQueries({ queryKey }))),
  })
}

export const useDeleteSurvey = (id: number) => useMutation({ mutationFn: () => api<void>('DELETE', `/feedback/${id}/`) })

/** Forget a deleted survey. Call after leaving its page, so it is not asked for again. */
export function useForgetSurvey() {
  const client = useQueryClient()
  return (id: number) => {
    client.removeQueries({ queryKey: ['survey', id] })
    void client.invalidateQueries({ queryKey: ['surveys'] })
    void client.invalidateQueries({ queryKey: ['survey-hub'] })
  }
}
