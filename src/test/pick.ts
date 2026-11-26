import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect } from 'vitest'

/** Chooses from a befui select. jsdom cannot open it with a mouse, so this uses the keyboard, as a person can. */
export async function pick(label: string, option: string) {
  const box = await screen.findByRole('combobox', { name: label })
  await waitFor(() => expect(box).toBeEnabled())
  box.focus()
  await userEvent.keyboard('{Enter}')
  ;(await screen.findByRole('option', { name: option })).focus()
  await userEvent.keyboard('{Enter}')
}
