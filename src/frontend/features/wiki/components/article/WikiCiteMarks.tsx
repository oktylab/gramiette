import type { ReactElement } from 'react'
import { WIKI_CITE_LOOK } from '@/frontend/features/wiki/config/wiki'
import type { WikiCitations } from '@/frontend/features/wiki/utils/wikiParseBlocks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface WikiCiteMarksProps {
  keys: string[]
  citations: WikiCitations
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WikiCiteMarks({ keys, citations: { refs, keys: numbered, onOpen } }: WikiCiteMarksProps): ReactElement {
  return (
    <>
      {keys.map((key) => {
        const source = refs[key]
        if (!source) return null
        return (
          <button
            key={key}
            type="button"
            className={WIKI_CITE_LOOK}
            aria-label={`${numbered.indexOf(key) + 1}, ${source.authors} ${source.year}`}
            onClick={() => onOpen(source)}
          >
            {numbered.indexOf(key) + 1}
          </button>
        )
      })}
    </>
  )
}
