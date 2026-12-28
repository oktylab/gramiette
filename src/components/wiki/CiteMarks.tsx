import type { ReactNode } from 'react'
import type { Citations } from './citations'

interface Props {
  keys: string[]
  citations: Citations
}

// The numbers in the text. A tap opens the study.
export function CiteMarks({ keys, citations: { refs, keys: numbered, onOpen } }: Props): ReactNode {
  return keys.map((key) => {
    const source = refs[key]
    if (!source) return null
    return (
      <button
        key={key}
        type="button"
        className="cite"
        aria-label={`${source.authors} ${source.year}`}
        onClick={() => onOpen(source)}
      >
        {numbered.indexOf(key) + 1}
      </button>
    )
  })
}
