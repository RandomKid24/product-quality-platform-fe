import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { product, productList } from '@/test/products'
import { open, server, type Answer } from '@/test/server'
import { signedIn } from '@/test/session'
import { meta } from '@/test/tickets'

const app = (more: Record<string, Answer[]> = {}) =>
  server({ 'GET session/': [[200, signedIn]], 'GET meta/': [[200, meta]], 'GET products/': [[200, productList]], 'GET products/3/': [[200, product]], ...more })

describe('products', () => {
  test('lists products as plain text, with no way to create one', async () => {
    app()
    open('/products')
    expect(await screen.findByRole('link', { name: '<b>Aurum</b>' })).toHaveAttribute('href', '/products/3')
    expect(screen.getByText('Shop <script>x</script>')).toBeInTheDocument()
    expect(screen.getByText('Critical')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '4 open errors' })).toHaveAttribute('href', '/errors?product=3')
    expect(screen.getByRole('link', { name: '9 open tickets' })).toHaveAttribute('href', '/tickets?product=3')
    expect(screen.getByRole('img', { name: '12 errors in the last 7 days' })).toBeInTheDocument()
    expect(within(screen.getByRole('main')).queryByRole('button', { name: /new|add|edit|create/i })).not.toBeInTheDocument()
  })

  test('keeps search in the address and sends it', async () => {
    const api = app()
    const router = open('/products?sort=-versions')
    await screen.findByRole('link', { name: '<b>Aurum</b>' })
    expect(api.sent()).toContain('GET products/?sort=-versions')
    await userEvent.type(screen.getByRole('searchbox', { name: /search products/i }), 'au')
    await waitFor(() => expect(router.state.location.search).toBe('?sort=-versions&q=au'))
  })

  test('has empty and error states', async () => {
    app({ 'GET products/': [[200, { ...productList, results: [], count: 0 }]] })
    open('/products')
    expect(await screen.findByText('No products yet')).toBeInTheDocument()
  })

  test('shows the server message when it fails', async () => {
    app({ 'GET products/': [[429, { message: 'Too many requests.' }]] })
    open('/products')
    expect(await screen.findByText('Too many requests.')).toBeInTheDocument()
  })

  test('shows one product with its releases and milestones', async () => {
    app()
    open('/products/3')
    expect(await screen.findByRole('heading', { level: 1, name: '<b>Aurum</b>' })).toBeInTheDocument()
    expect(screen.getByText('1.4.0')).toBeInTheDocument()
    expect(screen.getByText('Released 14 Oct 2026')).toBeInTheDocument()
    expect(screen.getByText('Not released yet')).toBeInTheDocument()
    expect(screen.getByText('Public <i>beta</i>')).toBeInTheDocument()
    expect(screen.getByText('In progress')).toBeInTheDocument()
    expect(screen.getByText('Dev One')).toBeInTheDocument() // no link: team pages need a membership id, this is a user id
    expect(screen.getByText('4.3')).toBeInTheDocument()
    expect(screen.queryByText('fe')).not.toBeInTheDocument() // a stage code with no label is not shown
  })

  test('a product you cannot open says not found', async () => {
    app({ 'GET products/3/': [[404, { message: 'Not found.' }]] })
    open('/products/3')
    expect(await screen.findByText('Product not found')).toBeInTheDocument()
  })
})
