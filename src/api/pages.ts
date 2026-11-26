import { api } from './client'

/** Every page of a paged list, for choice lists. 100 is the largest page the server gives. */
export async function allPages<T>(path: string): Promise<T[]> {
  const rows: T[] = []
  for (let page = 1, pages = 1; page <= pages; page++) {
    const data = await api<{ results: T[]; pages: number }>('GET', `${path}?per_page=100&sort=name&page=${page}`)
    rows.push(...data.results)
    pages = data.pages
  }
  return rows
}
