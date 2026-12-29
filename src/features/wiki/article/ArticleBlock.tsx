import type { ReactElement } from 'react'
import { ArticleTable } from './ArticleTable'
import type { Block } from './blocks'
import type { Citations } from './citations'
import { Words } from './Words'

export function ArticleBlock({ block, citations }: { block: Block; citations: Citations }): ReactElement {
  if (block.kind === 'table') return <ArticleTable table={block} citations={citations} />
  if (block.kind === 'list') {
    const List = block.ordered ? 'ol' : 'ul'
    return (
      <List>
        {block.items.map((parts, i) => (
          <li key={i}>
            <Words parts={parts} citations={citations} />
          </li>
        ))}
      </List>
    )
  }
  const words = <Words parts={block.parts} citations={citations} />
  if (block.kind === 'heading') {
    const Heading = block.isSmall ? 'h3' : 'h2'
    return <Heading id={block.id}>{words}</Heading>
  }
  return block.kind === 'quote' ? <blockquote>{words}</blockquote> : <p>{words}</p>
}
