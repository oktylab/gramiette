import type { ReactElement } from 'react'
import type { Inline } from './blocks'
import type { Citations } from './citations'
import { CiteMarks } from './CiteMarks'
import { Words } from './Words'
import { WIKI } from './Word.const'
import { PageLink } from '@/components/ui'

interface WordProps {
  part: Inline
  citations: Citations
}

// One run of text that looks the same, with what stands inside it.
export function Word({ part, citations }: WordProps): ReactElement {
  if ('text' in part) return part.kind === 'code' ? <code>{part.text}</code> : <>{part.text}</>
  if (part.kind === 'cite') return <CiteMarks keys={part.keys} citations={citations} />
  const words = <Words parts={part.parts} citations={citations} />
  if (part.kind !== 'link') return part.kind === 'strong' ? <strong>{words}</strong> : <em>{words}</em>
  if (part.href.startsWith(WIKI)) return <PageLink href={`/wiki/${part.href.slice(WIKI.length)}`}>{words}</PageLink>
  return (
    <a href={part.href} target="_blank" rel="noreferrer">
      {words}
    </a>
  )
}
