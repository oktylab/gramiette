import type { ReactElement } from 'react'
import { TableRow } from './TableRow'

export interface TableData {
  columns: string[]
  /** the first cell of each names it */
  rows: string[][]
}

interface ChartTableProps extends TableData {
  caption: string
  /** for screen readers only */
  hidden?: boolean
}

// The numbers of a chart.
export function ChartTable({ columns, rows, caption, hidden }: ChartTableProps): ReactElement {
  const heads = columns.map((column) => (
    <th key={column} scope="col">
      {column}
    </th>
  ))
  return (
    <div className={hidden ? 'sr-only' : 'ctable'}>
      <table>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>{heads}</tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <TableRow key={i} cells={cells} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
