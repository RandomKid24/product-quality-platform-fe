import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api, BASE, isStatus } from './client'
import type { Named, Option } from './tickets'

export interface ReportItem { key: string; title: string; blurb: string; group: string; /** Any of period, product, person. */ filters: string[] }
export interface ReportList { reports: ReportItem[]; groups: Option[]; periods: Option[] }
export interface Report extends ReportItem {
  start: string
  end: string
  /** The preset in use; blank for chosen dates. */
  period: string
  columns: string[]
  numeric_columns: number[]
  /** Ready to show. At most `limit`. */
  rows: string[][]
  total: number
  limit: number
  kpis: { label: string; value: string }[]
  note: string
  products: Named[]
  people: Named[]
}

export const REPORT_PARAMS = ['period', 'start', 'end', 'product', 'person']

export const useReports = () => useQuery({ queryKey: ['reports'], queryFn: () => api<ReportList>('GET', '/reports/') })

// The last result stays on screen while a filter changes, but never another report's.
export const useReport = (key: string, query: string) =>
  useQuery({
    queryKey: ['report', key, query],
    queryFn: () => api<Report>('GET', `/reports/${encodeURIComponent(key)}/${query}`),
    placeholderData: (previous, last) => (last?.queryKey[1] === key ? keepPreviousData(previous) : undefined),
    refetchOnWindowFocus: (query) => !isStatus(query.state.error, 404),
  })

/** The address of the file, for a plain link: the browser downloads it with the session cookie. */
export const downloadUrl = (key: string, query: string, format: 'csv' | 'xlsx') =>
  `${BASE}/reports/${encodeURIComponent(key)}/${query}${query ? '&' : '?'}export=${format}`
