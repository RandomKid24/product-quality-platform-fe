import { useQuery } from '@tanstack/react-query'
import { api, isStatus } from './client'

export interface SdkStep { title: string; lang: string; code: string }
export interface SdkFramework { key: string; label: string; lang: string; install: string; steps: SdkStep[] }
export interface SdkGuide { base_url: string; sdk_guide: SdkFramework[]; sdk_check: string }
export interface DocField { name: string; type: string; required: boolean; limits: string; note: string }
export interface DocEndpoint {
  key: string
  title: string
  method: string
  path: string
  summary: string
  notes: string[]
  response: string
  /** Example code, by language. */
  snippets: Record<string, string>
  fields: DocField[]
}
export interface ApiDocs extends SdkGuide { endpoints: DocEndpoint[]; error_codes: { code: string; text: string }[]; can_manage_keys: boolean }

export const useSdkGuide = () => useQuery({ queryKey: ['sdk-guide'], queryFn: () => api<SdkGuide>('GET', '/profile/sdk-guide/') })
export const useApiDocs = (product: number) =>
  useQuery({ queryKey: ['api-docs', product], queryFn: () => api<ApiDocs>('GET', `/products/${product}/api-docs/`), refetchOnWindowFocus: (query) => !isStatus(query.state.error, 404) })
