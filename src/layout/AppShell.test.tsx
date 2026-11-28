import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { expect, test } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AppShell } from './AppShell'

test('closing the mobile menu puts focus back on the menu button', async () => {
  render(<TooltipProvider><RouterProvider router={createMemoryRouter([{ path: '/', element: <AppShell>Page</AppShell> }])} /></TooltipProvider>)
  const button = screen.getByRole('button', { name: 'Open menu' })
  button.focus()
  await userEvent.keyboard('{Enter}')
  await screen.findByRole('dialog')
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  await expect.poll(() => document.activeElement).toBe(button)
})
