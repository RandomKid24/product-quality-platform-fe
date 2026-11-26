import { render, screen, waitForElementToBeRemoved } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { expect, test } from 'vitest'
import { AppShell } from './AppShell'

test('closing the mobile menu puts focus back on the menu button', async () => {
  render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <AppShell>Page</AppShell> }])} />)
  const button = screen.getByRole('button', { name: 'Open menu' })
  button.focus()
  await userEvent.keyboard('{Enter}')
  const dialog = await screen.findByRole('dialog')
  await userEvent.keyboard('{Escape}')
  await waitForElementToBeRemoved(dialog)
  await expect.poll(() => document.activeElement).toBe(button)
})
