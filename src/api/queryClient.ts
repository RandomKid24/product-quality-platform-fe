import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { ApiError, isStatus } from './client'

export const SESSION_KEY = ['session']
export const NOTICE_KEY = ['notice']
/** The sidebar's counts. */
export const BADGES_KEY = ['badges']
/** The first part of every key that holds app users, saved cards or email settings. */
export const PRIVATE_KEY = 'private'

export function createQueryClient() {
  // The server says "no_workspace" only once, so keep its message for the login page.
  const keepNotice = (error: unknown) => {
    if (error instanceof ApiError && error.status === 401 && error.code === 'no_workspace')
      client.setQueryData(NOTICE_KEY, error.message)
  }
  // Any 401 re-checks the session, and the route guard then sends the person to login.
  const onError = (error: unknown) => {
    keepNotice(error)
    if (isStatus(error, 401)) void client.resetQueries({ queryKey: SESSION_KEY })
  }
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (query.queryKey[0] === SESSION_KEY[0]) keepNotice(error)
        else onError(error)
      },
    }),
    // Any write can change the sidebar's counts.
    mutationCache: new MutationCache({ onError, onSettled: () => void client.invalidateQueries({ queryKey: BADGES_KEY }) }),
    // A 403 goes to the route error screen, which shows "No access".
    defaultOptions: { queries: { retry: false, throwOnError: (error) => isStatus(error, 403) } },
  })
  client.setQueryDefaults(NOTICE_KEY, { gcTime: Infinity })
  return client
}
