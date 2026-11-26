// The server sends plain text. This only marks which pieces are links or mentions; React escapes everything.
export interface Mention { id: number; name: string; username: string }

export type TextPart =
  | { type: 'text'; text: string }
  | { type: 'link'; text: string }
  | { type: 'mention'; text: string; name: string }

const URL_PATTERN = String.raw`https?:\/\/[^\s<>"]+`
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Drops punctuation that ends the sentence rather than the address. A ")" stays when the address opened it. */
function trimUrl(url: string) {
  let end = url.length
  while (end > 0) {
    const last = url[end - 1]!
    const unopened = last === ')' && !url.slice(0, end - 1).includes('(')
    if (!/[.,;:!?'\]}]/.test(last) && !unopened) break
    end -= 1
  }
  return url.slice(0, end)
}

export function splitText(text: string, { links = false, mentions = [] as Mention[] } = {}): TextPart[] {
  const patterns: string[] = []
  if (links) patterns.push(`(?<url>${URL_PATTERN})`)
  if (mentions.length) {
    // Longest first, and only a whole username: @dev is not in @devon, @dev.ops or ann@dev.com.
    const names = mentions.map((m) => escape(m.username)).sort((a, b) => b.length - a.length).join('|')
    patterns.push(String.raw`(?<![\p{L}\p{N}_.@+\-])@(?:${names})(?![\p{L}\p{N}_]|[.@+\-][\p{L}\p{N}_])`)
  }
  if (!patterns.length) return [{ type: 'text', text }]

  const out: TextPart[] = []
  let done = 0
  for (const match of text.matchAll(new RegExp(patterns.join('|'), 'giu'))) {
    const url = match.groups?.url
    const found = url ? trimUrl(url) : match[0]
    if (match.index > done) out.push({ type: 'text', text: text.slice(done, match.index) })
    if (url) out.push({ type: 'link', text: found })
    else {
      const who = mentions.find((m) => m.username.toLowerCase() === found.slice(1).toLowerCase())!
      out.push({ type: 'mention', text: found, name: who.name })
    }
    done = match.index + found.length
  }
  if (done < text.length) out.push({ type: 'text', text: text.slice(done) })
  return out
}
