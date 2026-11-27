import { useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

/** Private to the signed-in person, and the same list in every company. */
export interface Todo {
  id: number
  text: string
  /** 1 low, 2 medium, 3 high. */
  priority: number
  due: string | null
  done: boolean
  is_overdue: boolean
  completed_at: string | null
  created_at: string
  /** Hours as the server wrote them, such as "1.50". */
  hours_spent: string | null
  /** What to put in the time box when finishing it. */
  suggested_time: string
}

export interface NewTodo { text: string; priority: number; due?: string }

/** The server sorts the list. Keep its order. */
export const useTodos = () => useQuery({ queryKey: ['todos'], queryFn: () => api<{ todos: Todo[] }>('GET', '/todos/') })

/** Every change reloads the list, also after a failure: the server owns the order and a missing item has to go. */
function useTodoMutation<Send, Back>(send: (value: Send) => Promise<Back>, key?: unknown[]) {
  const client = useQueryClient()
  return useMutation({
    mutationKey: key,
    mutationFn: send,
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ['home'] }) // finishing one logs time on today's DSR
      return client.invalidateQueries({ queryKey: ['todos'] })
    },
  })
}

export const useAddTodo = () => useTodoMutation((todo: NewTodo) => api<Todo>('POST', '/todos/', todo))
export const useClearDone = () => useTodoMutation(() => api<{ deleted: number }>('POST', '/todos/clear-done/'))

/** `done` sets the state, it does not flip it. `hours` goes on today's DSR. */
export const useSetDone = (id: number) =>
  useTodoMutation((body: { done: boolean; hours?: string }) => api<Todo>('POST', `/todos/${id}/done/`, body), ['todo', id])
export const useDeleteTodo = (id: number) => useTodoMutation(() => api<void>('DELETE', `/todos/${id}/`), ['todo', id])

export const useTodoBusy = (id: number) => useMutationState({ filters: { mutationKey: ['todo', id], status: 'pending' } }).length > 0
