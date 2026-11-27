// A project is a product. Shapes from GET /api/web/v1/schema/ (apps/webapi/projects.py).
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from './client'
import { once } from './products'
import type { Named, Option } from './tickets'

export interface Crunch {
  id: number; feature: string; due: string; reason: string; done: boolean; done_at: string | null
  /** done, late, soon (within 3 days) or open. */
  state: string
}
export interface ProjectCard {
  /** The product id. */
  id: number
  name: string; stage: string; stage_label: string
  /** Days in this phase. */
  days: number
  /** Past the phase's planned end; 0 when on time. */
  late_days: number
  lead: Named | null
  pod: Named[]
  phases: string[]
  start_date: string | null; end_date: string | null
  crunch_open: number
  next_crunch: Crunch | null
}
export interface Board { stages: { key: string; label: string }[]; results: ProjectCard[]; can_add: boolean }
export interface PhaseNode {
  key: string; label: string; state: 'off' | 'now' | 'done' | 'next'
  since: string | null; days: number | null
  planned_start?: string | null; planned_end?: string | null; planned_hours?: number | null
}
export interface Lifecycle extends ProjectCard {
  nodes: PhaseNode[]
  next_stage: string | null
  /** May move it, write in its log and change its plan. */
  can_work: boolean
  mention_people: { username: string; name: string }[]
}
export interface PhaseRow { phase: string; start: string | null; end: string | null; hours: number | null }
export interface Plan {
  start_date: string | null; end_date: string | null
  tech_stack: string[]
  srs: string; srs_updated_at: string | null
  phases: string[]
  schedule: PhaseRow[]
  lead: Named | null
  pod: Named[]
  can_work: boolean
  /** Ready-made sets of phases. */
  presets: Record<string, string[]>
  members: (Named & { role: string })[]
}
export interface PlanEdit {
  start_date?: string | null; end_date?: string | null
  tech_stack?: string[]
  srs?: string
  phases?: string[]
  /** Replaces the whole schedule. */
  schedule?: { phase: string; start: string | null; end: string | null; hours: string | null }[]
  lead_id?: number | null
  pod_ids?: number[]
}
export interface LogEntry {
  id: number; kind: string; kind_label: string; author: Named | null; body: string
  from_stage: string; to_stage: string; created_at: string
}
export interface LogList { results: LogEntry[]; can_work: boolean; count: number; page: number; pages: number }

/** The kinds a person can write; the others are written by the server. */
export const WRITE_KINDS: Option[] = [
  { value: 'update', label: 'Update' }, { value: 'blocker', label: 'Blocker' },
  { value: 'decision', label: 'Decision' }, { value: 'correction', label: 'Correction' },
]

export const BOARD_FILTER_KEYS = ['q', 'lead', 'late', 'crunch']
export const useBoard = (query: string) =>
  useQuery({ queryKey: ['projects', query], queryFn: () => api<Board>('GET', `/projects/${query}`), placeholderData: keepPreviousData })
export const useLifecycle = (id: number) =>
  useQuery({ queryKey: ['project', id, 'lifecycle'], queryFn: () => api<Lifecycle>('GET', `/products/${id}/lifecycle/`) })
export const usePlan = (id: number) =>
  useQuery({ queryKey: ['project', id, 'plan'], queryFn: () => api<Plan>('GET', `/products/${id}/project/`), refetchOnWindowFocus: false })
export const useCrunch = (id: number) =>
  useQuery({ queryKey: ['project', id, 'crunch'], queryFn: () => api<{ results: Crunch[]; can_work: boolean }>('GET', `/products/${id}/crunch/`) })
export const useLog = (id: number, query: string) =>
  useQuery({ queryKey: ['project', id, 'log', query], queryFn: () => api<LogList>('GET', `/products/${id}/log/${query}`), placeholderData: keepPreviousData })

export const createProject = (body: { name: string; stage?: string }) => api<ProjectCard>('POST', '/projects/', body, once)
export const moveStage = (id: number, body: { to: string; reason: string }) => api<ProjectCard>('POST', `/products/${id}/stage/`, body)
export const savePlan = (id: number, body: PlanEdit) => api<Plan>('PATCH', `/products/${id}/project/`, body)
export const addLog = (id: number, body: { kind: string; body: string }) => api<LogEntry>('POST', `/products/${id}/log/`, body, once)
export const addCrunch = (id: number, body: { feature: string; due: string; reason: string }) => api<Crunch>('POST', `/products/${id}/crunch/`, body, once)
export const finishCrunch = (item: number) => api<Crunch>('POST', `/crunch/${item}/done/`)
