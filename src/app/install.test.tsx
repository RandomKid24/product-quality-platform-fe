import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { signedIn } from '@/test/session'
import { open, server } from '@/test/server'

test('the account menu offers Install app only when the browser allows it, and opens the browser box', async () => {
  server({ 'GET session/': [[200, signedIn]] })
  open('/home')
  await userEvent.click(await screen.findByRole('button', { name: 'Account menu' }))
  await userEvent.keyboard('{Escape}')

  const prompt = vi.fn().mockResolvedValue(undefined)
  act(() => {
    window.dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt }))
  })
  await userEvent.click(screen.getByRole('button', { name: 'Account menu' }))
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Install app' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Install now' }))
  expect(prompt).toHaveBeenCalledOnce()
})

test('the sidebar has an Install app button while the browser offers install', async () => {
  server({ 'GET session/': [[200, signedIn]] })
  open('/home')
  await screen.findByRole('button', { name: "What's new" })
  const prompt = vi.fn().mockResolvedValue(undefined)
  act(() => {
    window.dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt }))
  })
  await userEvent.click(await screen.findByRole('button', { name: 'Install app' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Install now' }))
  expect(prompt).toHaveBeenCalledOnce()
})

test('with no browser offer, Install app is still in the sidebar and shows the steps', async () => {
  server({ 'GET session/': [[200, signedIn]] })
  open('/home')
  await userEvent.click(await screen.findByRole('button', { name: 'Install app' }))
  expect(await screen.findByRole('dialog')).toHaveTextContent('Add to Home Screen')
  await userEvent.click(screen.getByRole('button', { name: 'Install now' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('did not open the install box')
})
