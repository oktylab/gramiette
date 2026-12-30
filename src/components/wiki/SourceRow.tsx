import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import type { WikiRef } from './wikiFile'

interface SourceRowProps {
  source: WikiRef
  number?: number
  onOpen: (source: WikiRef) => void
}

export function SourceRow({ source, number, onOpen }: SourceRowProps): ReactElement {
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
