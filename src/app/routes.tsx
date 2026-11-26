import { Navigate, type RouteObject } from 'react-router'
import { AppShell } from '@/layout/AppShell'
import { Login } from '@/pages/Login'
import { NotFound } from '@/pages/NotFound'
import { RouteError } from '@/pages/RouteError'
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
            element: <AppShell />,
            children: [
              {
                // Errors inside a page keep the shell around them.
                errorElement: <RouteError />,
                children: [
                  { path: '/', element: <Navigate to="/tickets" replace /> },
                  { path: '/tickets', element: <Tickets /> },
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
