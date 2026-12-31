import type { ReactElement } from 'react'
import { WIKI_SPACE_LOOKS } from '@/frontend/features/wiki/config/wiki'
import type { WikiBlock, WikiCitations } from '@/frontend/features/wiki/utils/wikiParseBlocks'
import type { WikiSpace } from '@/frontend/features/wiki/utils/wikiSpace'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { WikiArticleList } from './WikiArticleList'
import { WikiArticleTable } from './WikiArticleTable'
import { WikiText } from './WikiText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface WikiArticleBlockProps {
  block: WikiBlock
  space: WikiSpace
  citations: WikiCitations
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WikiArticleBlock({ block, space, citations }: WikiArticleBlockProps): ReactElement {
  if (block.kind === 'table') return <WikiArticleTable table={block} space={space} citations={citations} />
  if (block.kind === 'list') return <WikiArticleList list={block} space={space} citations={citations} />
  const look = WIKI_SPACE_LOOKS[space]
  const words = <WikiText parts={block.parts} citations={citations} />
  if (block.kind !== 'heading') {
    if (block.kind === 'paragraph') return <p className={look}>{words}</p>
    return (
      <blockquote className={uiLooks(look, 'border-s-2 border-s-label-4 ps-[1em] text-label-2')}>{words}</blockquote>
    )
  }
  const Heading = block.isSmall ? 'h3' : 'h2'
  return (
    <Heading
      id={block.id}
      className={uiLooks('font-640 text-label', look, !block.isSmall && 'text-20/1.25 tracking-22')}
    >
      {words}
    </Heading>
  )
}
