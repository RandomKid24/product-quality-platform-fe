import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import * as b from '@/test/batch10'
import { open, server, type Answer } from '@/test/server'
import { signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const projects = {
  stages: [{ key: 'creation', label: 'Creation' }, { key: 'fe', label: 'FE' }, { key: 'be', label: 'BE' }, { key: 'live', label: 'Live' }],
  results: [b.card], can_add: true,
}
const app = (more: Record<string, Answer[]> = {}) =>
  server({
    'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET projects/': [[200, projects]], 'GET tickets/people/': [[200, { results: [] }]],
    'GET products/3/lifecycle/': [[200, { ...b.lifecycle, can_work: true }]], ...more,
  })
const moveTo = async (stage: string) => {
  await userEvent.click(await screen.findByRole('button', { name: 'Move Aurora' }))
  await userEvent.click(await screen.findByRole('menuitem', { name: stage }))
}

describe('project board', () => {
  test('moving asks why, then sends the phase and the reason', async () => {
    const api = app({ 'POST products/3/stage/': [[200, { ...b.card, stage: 'live', stage_label: 'Live' }]] })
    open('/projects')
    await moveTo('Live')
    const dialog = within(await screen.findByRole('dialog', { name: 'Move to another phase' }))
    expect(api.sent()).not.toContain('POST products/3/stage/')
    await userEvent.type(dialog.getByRole('textbox', { name: 'Why are you moving it?' }), 'Shipped')
    await userEvent.click(dialog.getByRole('button', { name: 'Move project' }))
    await waitFor(() => expect(api.bodyOf('POST products/3/stage/')).toEqual({ to: 'live', reason: 'Shipped' }))
  })

  test('offers only the phases the project uses', async () => {
    app()
    open('/projects')
    await userEvent.click(await screen.findByRole('button', { name: 'Move Aurora' }))
    expect((await screen.findAllByRole('menuitem')).map((i) => i.textContent)).toEqual(['Creation', 'Live'])
  })

  test('a person who may not move it is told, and nothing is sent', async () => {
    const api = app({ 'GET products/3/lifecycle/': [[200, { ...b.lifecycle, can_work: false }]] })
    open('/projects')
    await moveTo('Live')
    expect(await screen.findByText('Only the lead, the project team, owners and admins can move this project.')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Why are you moving it?' })).not.toBeInTheDocument()
    expect(api.sent().filter((s) => s.startsWith('POST'))).toEqual([])
  })

  test('groups collapse, and + starts a project in that phase', async () => {
    app()
    open('/projects')
    await screen.findByRole('region', { name: 'FE' })
    await userEvent.click(screen.getByRole('button', { name: 'Build, 1 project', expanded: true }))
    expect(screen.queryByRole('region', { name: 'FE' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Build, 1 project', expanded: false }))
    await userEvent.click(screen.getByRole('button', { name: 'Add to Live' }))
    expect(within(await screen.findByRole('dialog', { name: 'New project' })).getByRole('combobox', { name: 'Starting phase' })).toHaveTextContent('Live')
  })
})
