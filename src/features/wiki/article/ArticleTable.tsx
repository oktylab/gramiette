import type { ReactElement } from 'react'
import { plainWords, type TableBlock } from './blocks'
import type { Citations } from './citations'
import { Words } from './Words'

// It scrolls sideways by itself, so a finger on it does not go back a page.
export function ArticleTable({ table, citations }: { table: TableBlock; citations: Citations }): ReactElement {
  const { head, rows } = table
  return (
    <div className="tbl" tabIndex={0} role="region" aria-label={head.map(plainWords).join(', ')} data-noswipe>
      <table>
        <thead>
          <tr>
            {head.map((parts, i) => (
              <th key={i}>
                <Words parts={parts} citations={citations} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i}>
              {cells.map((parts, k) => (
                <td key={k}>
                  <Words parts={parts} citations={citations} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
