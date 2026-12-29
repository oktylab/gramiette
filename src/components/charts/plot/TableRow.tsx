import type { ReactElement } from 'react'

interface TableRowProps {
  /** the first one names the row */
  cells: string[]
}

export function TableRow({ cells: [name, ...cells] }: TableRowProps): ReactElement {
  return (
    <tr>
      <th scope="row">{name}</th>
      {cells.map((cell, column) => (
        <td key={column}>{cell}</td>
      ))}
    </tr>
  )
}
