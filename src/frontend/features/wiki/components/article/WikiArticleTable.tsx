import type { ReactElement } from 'react'
import { WIKI_SPACE_LOOKS } from '@/frontend/features/wiki/config/wiki'
import { type WikiCitations, plainWords, type WikiTableBlock } from '@/frontend/features/wiki/utils/wikiParseBlocks'
import type { WikiSpace } from '@/frontend/features/wiki/utils/wikiSpace'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { WikiText } from './WikiText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface WikiArticleTableProps {
  table: WikiTableBlock
  space: WikiSpace
  citations: WikiCitations
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WikiArticleTable({ table, space, citations }: WikiArticleTableProps): ReactElement {
  const { head, rows } = table
  return (
    <div
      className={uiLooks(WIKI_SPACE_LOOKS[space], 'overflow-x-auto rounded-card bg-card text-15/1.4')}
      tabIndex={0}
      role="region"
      aria-label={head.map(plainWords).join(', ')}
      data-noswipe
    >
      <table className="w-full">
        <thead>
          <tr>
            {head.map((parts, i) => (
              <th key={i} className="min-w-84 px-14 py-11 text-start align-top text-14 font-600 text-label-2">
                <WikiText parts={parts} citations={citations} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i}>
              {cells.map((parts, k) => (
                <td key={k} className="min-w-84 border-t-[0.5px] border-t-hairline px-14 py-11 text-start align-top">
                  <WikiText parts={parts} citations={citations} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
