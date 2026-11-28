import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { Button } from './button'
import { TooltipProvider } from './tooltip'

test('an icon button shows its name on keyboard focus, and a text button has no tooltip', async () => {
  render(<TooltipProvider><Button size="icon" aria-label="Next day">›</Button><Button aria-label="Save all">Save</Button></TooltipProvider>)
  await userEvent.tab()
  expect(await screen.findByRole('tooltip')).toHaveTextContent('Next day')
  await userEvent.tab()
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})
