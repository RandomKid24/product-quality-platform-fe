// For tests only. Shapes follow the backend's schema (TodoList, Todo, Deleted).
const base = { done: false, is_overdue: false, completed_at: null, created_at: '2026-11-26T09:00:00+05:30', hours_spent: null, suggested_time: '45m' }
export const late = { ...base, id: 1, text: 'Send the <b>report</b>', priority: 3, due: '2026-10-14', is_overdue: true }
export const later = { ...base, id: 2, text: 'Tidy the backlog', priority: 1, due: null }
export const finished = {
  ...base, id: 3, text: 'Call the client', priority: 2, due: null, done: true,
  completed_at: '2026-11-26T11:00:00+05:30', hours_spent: '1.50', suggested_time: '1h 30m',
}
export const todos = { todos: [late, later, finished] }
export const noTodos = { todos: [] }
