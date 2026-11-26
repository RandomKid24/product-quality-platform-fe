import { splitText, type Mention } from '@/lib/text'

/** Server text with its line breaks kept. Never rendered as HTML. */
export function PlainText({ text, links, mentions }: { text: string; links?: boolean; mentions?: Mention[] }) {
  return (
    <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
      {splitText(text, { links, mentions }).map((part, i) =>
        part.type === 'link' ? (
          <a key={i} href={part.text} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{part.text}</a>
        ) : part.type === 'mention' ? (
          <span key={i} title={part.name} className="rounded-sm bg-accent px-1 font-medium text-accent-foreground">{part.text}</span>
        ) : (
          part.text
        ),
      )}
    </p>
  )
}
