import type { ReactElement } from 'react'
import type { ChartTableData } from '@/frontend/schemas/chartFrame'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ChartTableProps extends ChartTableData {
  caption: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ChartTable({ columns, rows, caption }: ChartTableProps): ReactElement {
  const heads = columns.map((column) => (
    <th key={column} scope="col">
      {column}
    </th>
  ))
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>{heads}</tr>
        </thead>
        <tbody>
          {rows.map(([name, ...cells], i) => (
            <tr key={i}>
              <th scope="row">{name}</th>
              {cells.map((cell, column) => (
                <td key={column}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
