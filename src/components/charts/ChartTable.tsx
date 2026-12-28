import type { ReactElement, ReactNode } from 'react'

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
export function ChartTable({ columns, rows, caption, hidden }: ChartTableProps): ReactNode {
  const row = ([name, ...cells]: string[], i: number): ReactElement => (
    <tr key={i}>
      <th scope="row">{name}</th>
      {cells.map((cell, column) => (
        <td key={column}>{cell}</td>
      ))}
    </tr>
  )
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
        <tbody>{rows.map(row)}</tbody>
      </table>
    </div>
  )
}
