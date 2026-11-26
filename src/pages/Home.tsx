import { TodoCard } from '@/todos/TodoCard'

export function Home() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Home</h1>
      <TodoCard />
    </div>
  )
}
