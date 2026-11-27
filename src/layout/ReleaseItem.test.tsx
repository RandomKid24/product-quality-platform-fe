import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { ReleaseItem } from './ReleaseItem'

test('keeps the allowed tags and drops everything else', () => {
  const html = '<strong>New.</strong> Use <code>&lt;b&gt;</code> <a href="javascript:alert(1)">bad</a> <a href="/old/">old</a> <a href="https://example.com/x">out</a><img src=x onerror="alert(1)"><script>alert(2)</script><ul class="changelog-sub"><li onclick="x()">sub</li></ul>'
  const { container } = render(<ReleaseItem html={html} />)
  expect(container.querySelector('strong')).toHaveTextContent('New.')
  expect(container.querySelector('code')).toHaveTextContent('<b>')
  expect([...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['https://example.com/x'])
  expect(container.querySelectorAll('img, script, [onclick], [onerror]')).toHaveLength(0)
  expect(container).toHaveTextContent('bad old out')
  expect(container.querySelector('li')).toHaveTextContent('sub')
})
