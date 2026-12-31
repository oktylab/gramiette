import { bytesIn } from './download'
import { packedValue } from './packedValue'
import type { RawFood } from './packTable'
import { rowsBelow, sheetsOf } from './spreadsheet'
import type { Entries } from './zip'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function* blsFoods(download: Entries): Generator<RawFood> {
  const rows = sheetsOf(bytesIn(download, /BLS_4_0_Daten_.*_DE\.xlsx$/))[0]?.rows() ?? []
  for (const { header, row } of rowsBelow(rows, 'BLS Code')) {
    const values: RawFood['values'] = {}
    for (let at = 3; at < header.length - 1; at += 3) {
      const [column = ''] = (header[at] ?? '').split(' ')
      const value = packedValue(row[at] ?? '', 'TR')
      if (value !== null) values[column] = value
    }
    yield { id: row[0], en: row[2], de: row[1], values }
  }
}
