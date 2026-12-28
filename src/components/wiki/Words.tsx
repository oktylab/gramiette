import Link from 'next/link'
import { Fragment, type ReactNode } from 'react'
import type { Inline } from './blocks'
import type { Citations } from './citations'
import { CiteMarks } from './CiteMarks'

interface Props {
  parts: Inline[]
  citations: Citations
}

const WIKI = 'wiki:'

export function Words({ parts, citations }: Props): ReactNode {
  const draw = (part: Inline): ReactNode => {
    if ('text' in part) return part.kind === 'code' ? <code>{part.text}</code> : part.text
    if (part.kind === 'cite') return <CiteMarks keys={part.keys} citations={citations} />
    const words = <Words parts={part.parts} citations={citations} />
    if (part.kind !== 'link') return part.kind === 'strong' ? <strong>{words}</strong> : <em>{words}</em>
    if (part.href.startsWith(WIKI)) return <Link href={`/wiki/${part.href.slice(WIKI.length)}`}>{words}</Link>
    return (
      <a href={part.href} target="_blank" rel="noreferrer">
        {words}
      </a>
    )
  }
  return parts.map((part, i) => <Fragment key={i}>{draw(part)}</Fragment>)
}
