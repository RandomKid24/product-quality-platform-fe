import { createElement, type ReactNode } from 'react'

const KEPT: Record<string, string> = { STRONG: 'strong', CODE: 'code', UL: 'ul', LI: 'li' }
const STYLE: Record<string, string> = { code: 'rounded bg-muted px-1 font-mono text-xs', ul: 'mt-1 list-disc pl-5' }

function toReact(node: Node, key: number): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent
  if (!(node instanceof Element)) return null
  const children = [...node.childNodes].map(toReact)
  const tag = KEPT[node.tagName]
  if (tag) return createElement(tag, { key, className: STYLE[tag] }, ...children)
  const href = node.getAttribute('href') ?? ''
  if (node.tagName === 'A' && /^https?:\/\//.test(href)) return <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="underline">{children}</a>
  return <span key={key}>{children}</span> // any other tag keeps only its words
}

/** One changelog line. The server sends a little HTML; it is rebuilt from a short list of tags, never inserted as HTML. */
export function ReleaseItem({ html }: { html: string }) {
  // DOMParser makes a document that runs no scripts and loads nothing.
  const body = new DOMParser().parseFromString(html, 'text/html').body
  const nodes = [...body.childNodes]
  // An item's bold opening sentence is its title, so it gets its own line.
  const [first] = nodes
  if (first instanceof Element && first.tagName === 'STRONG') {
    return <><strong className="block font-semibold">{[...first.childNodes].map(toReact)}</strong>{nodes.slice(1).map(toReact)}</>
  }
  return <>{nodes.map(toReact)}</>
}
