import type { ReactElement } from 'react'
import type { Inline } from './blocks'
import type { Citations } from './citations'
import { Word } from './Word'

interface WordsProps {
  parts: Inline[]
  citations: Citations
}

export function Words({ parts, citations }: WordsProps): ReactElement {
  return (
    <>
      {parts.map((part, i) => (
        <Word key={i} part={part} citations={citations} />
      ))}
    </>
  )
}
