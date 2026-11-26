import { Navigate, type RouteObject } from 'react-router'
import { AuthedShell } from '@/layout/AuthedShell'
import { Board } from '@/pages/Board'
import { Login } from '@/pages/Login'
import { NotFound } from '@/pages/NotFound'
import { RouteError } from '@/pages/RouteError'
import { TicketDetail } from '@/pages/TicketDetail'
import { EditTicket, NewTicket } from '@/pages/TicketForm'
import { Tickets } from '@/pages/Tickets'
import { RequireAuth } from './RequireAuth'

export const routes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    children: [
      { path: '/login', element: <Login /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AuthedShell />,
            children: [
              {
                // Errors inside a page keep the shell around them.
                errorElement: <RouteError />,
                children: [
                  { path: '/', element: <Navigate to="/tickets" replace /> },
                  { path: '/tickets', element: <Tickets /> },
                  { path: '/tickets/board', element: <Board /> },
                  { path: '/tickets/new', element: <NewTicket /> },
                  { path: '/tickets/:id', element: <TicketDetail /> },
                  { path: '/tickets/:id/edit', element: <EditTicket /> },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]
