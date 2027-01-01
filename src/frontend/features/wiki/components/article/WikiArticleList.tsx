import type { ReactElement } from 'react'
import { WIKI_SPACE_LOOKS } from '@/frontend/features/wiki/config/wiki'
import type { WikiCitations, WikiListBlock } from '@/frontend/features/wiki/utils/wikiParseBlocks'
import type { WikiSpace } from '@/frontend/features/wiki/utils/wikiSpace'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { WikiText } from './WikiText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface WikiArticleListProps {
  list: WikiListBlock
  space: WikiSpace
  citations: WikiCitations
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WikiArticleList({ list, space, citations }: WikiArticleListProps): ReactElement {
  const { isOrdered, items } = list
  const List = isOrdered ? 'ol' : 'ul'
  return (
    <List className={uiLooks(WIKI_SPACE_LOOKS[space], isOrdered && 'list-decimal ps-[1.4em]')}>
      {items.map((parts, i) => (
        <li
          key={i}
          className={uiLooks(
            'not-first:mt-[0.5em]',
            !isOrdered &&
              'relative ps-[1.15em] before:absolute before:top-[0.62em] before:left-0 before:size-5 before:rounded-circle before:bg-label-3',
          )}
        >
          <WikiText parts={parts} citations={citations} />
        </li>
      ))}
    </List>
  )
}
