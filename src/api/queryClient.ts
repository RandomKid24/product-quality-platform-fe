import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { isStatus } from './client'

export const SESSION_KEY = ['session']

export function createQueryClient() {
  // Any 401 re-checks the session, and the route guard then sends the person to login.
  const onError = (error: unknown) => {
    if (isStatus(error, 401)) void client.resetQueries({ queryKey: SESSION_KEY })
  }
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (query.queryKey[0] !== SESSION_KEY[0]) onError(error)
      },
    }),
    mutationCache: new MutationCache({ onError }),
    // A 403 goes to the route error screen, which shows "No access".
    defaultOptions: { queries: { retry: false, throwOnError: (error) => isStatus(error, 403) } },
  })
  return client
}
