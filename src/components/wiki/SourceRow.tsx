import type { ReactNode } from 'react'
import { Row } from '@/components/ui'
import type { WikiRef } from '@/contracts/wiki'

interface Props {
  source: WikiRef
  /** its number on the page that cites it */
  number?: number
  onOpen: (source: WikiRef) => void
}

export function SourceRow({ source, number, onOpen }: Props): ReactNode {
  const [firstAuthor] = source.authors.split(',')
  const about = `${firstAuthor}, ${source.year}`
  return (
    <Row
      title={<span className="clamp">{source.title}</span>}
      subtitle={number === undefined ? about : `${number}. ${about}`}
      chevron
      onClick={() => onOpen(source)}
    />
  )
}
