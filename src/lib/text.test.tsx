import { describe, expect, test } from 'vitest'
import { formatDate, formatDateTime } from './format'
import { splitText } from './text'

const kinds = (text: string, usernames: string[] = [], links = false) =>
  splitText(text, { links, mentions: usernames.map((username, i) => ({ id: i, name: `Name ${username}`, username })) })
    .filter((part) => part.type !== 'text')
    .map((part) => part.text)

describe('dates, in India time', () => {
  test('look like 14 Oct 2026, with the day taken in Asia/Kolkata', () => {
    expect(formatDate('2026-10-14T00:30:00+05:30')).toBe('14 Oct 2026')
    expect(formatDate('2026-09-30T20:00:00+00:00')).toBe('1 Oct 2026')
    expect(formatDate('2026-09-05T12:00:00.123456+05:30')).toBe('5 Sep 2026')
    expect(formatDateTime('2026-11-26T12:11:37.027963+05:30')).toBe('26 Nov 2026, 12:11 pm')
  })
})

describe('plain text', () => {
  test('keeps every character, including line breaks and HTML-looking text', () => {
    const text = 'Steps:\n1. <b>Open</b> https://example.com/login.\n@dev'
    const parts = splitText(text, { links: true, mentions: [{ id: 1, name: 'Dev Rao', username: 'dev' }] })
    expect(parts.map((part) => part.text).join('')).toBe(text)
  })

  test('links only http and https, without the closing punctuation', () => {
    expect(kinds('See https://example.com/a?b=1. (http://x.in/y) javascript:alert(1)', [], true))
      .toEqual(['https://example.com/a?b=1', 'http://x.in/y'])
    expect(kinds('https://en.wikipedia.org/wiki/A_(b)', [], true)).toEqual(['https://en.wikipedia.org/wiki/A_(b)'])
    expect(kinds('https://example.com')).toEqual([])
  })

  test('highlights only whole usernames from that comment, in any case', () => {
    expect(kinds('@Dev can you? Thanks @dev.', ['dev'])).toEqual(['@Dev', '@dev'])
    expect(kinds('@devon @dev.ops ann@dev.com @nobody', ['dev'])).toEqual([])
    expect(kinds('@dev.ops and @dev', ['dev', 'dev.ops'])).toEqual(['@dev.ops', '@dev'])
    expect(kinds('@a+b', ['a+b'])).toEqual(['@a+b'])
  })
})
