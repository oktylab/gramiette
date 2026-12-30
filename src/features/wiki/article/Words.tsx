import { Fragment, type ReactElement } from 'react'
import { PageLink } from '@/components/ui'
import { CiteMarks } from './CiteMarks'
import type { Citations, Inline } from './parseBlocks'

const WIKI = 'wiki:'

interface WordsProps {
  parts: Inline[]
  citations: Citations
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function Words({ parts, citations }: WordsProps): ReactElement {
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>{drawn(part, citations)}</Fragment>
      ))}
    </>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function drawn(part: Inline, citations: Citations): ReactElement {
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
