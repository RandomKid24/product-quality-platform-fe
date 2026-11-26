import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { RouterProvider, type DataRouter } from 'react-router'
import { createQueryClient } from '@/api/queryClient'
import { Toaster } from '@/components/ui/toast'

export function App({ router }: { router: DataRouter }) {
  const [queryClient] = useState(createQueryClient)
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  )
}
