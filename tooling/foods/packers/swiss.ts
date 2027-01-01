import { bytesIn } from './download'
import { packedValue } from './packedValue'
import type { RawFood } from './packTable'
import { shortNumber } from './shortNumber'
import { rowsBelow, sheetsOf } from './spreadsheet'
import type { Entries } from './zip'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Names = Map<string, { name: string; also: string[] }>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function* swissFoods(download: Entries): Generator<RawFood> {
  const french = namesIn(bytesIn(download, /^(fr|Base_de_donnees)[^/]*\.xlsx$/))
  const german = namesIn(bytesIn(download, /^(de|Schweizer)[^/]*\.xlsx$/))
  const sheets = sheetsOf(bytesIn(download, /^(en|Swiss)[^/]*\.xlsx$/)).slice(0, 2)
  for (const [i, sheet] of sheets.entries())
    for (const { header, row } of rowsBelow(sheet.rows(), 'ID')) {
      const [number = '', , , en, synonyms = '', group = '', density] = row
      const [fr, de] = [french, german].map((names) => names.get(`${i} ${number}`))
      yield {
        id: `${i ? 'b' : 'g'}${number}`,
        en,
        fr: fr?.name,
        de: de?.name,
        also: [...wordsIn(synonyms), ...(fr?.also ?? []), ...(de?.also ?? [])],
        group: group.split('/')[0],
        density: shortNumber(density),
        values: valuesIn(header, row),
      }
    }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function namesIn(file: Buffer): Names {
  const names: Names = new Map()
  for (const [i, sheet] of sheetsOf(file).slice(0, 2).entries())
    for (const { row } of rowsBelow(sheet.rows(), 'ID'))
      names.set(`${i} ${row[0]}`, { name: row[3] ?? '', also: wordsIn(row[4] ?? '') })
  return names
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const wordsIn = (text: string): string[] =>
  text
    .split(/[;,]/)
    .map((word) => word.trim())
    .filter(Boolean)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function valuesIn(header: string[], row: string[]): RawFood['values'] {
  const values: RawFood['values'] = {}
  for (let at = 8; at < header.length - 1; at += 3) {
    const column = (header[at] ?? '').replace(/\s*\([^()]*g\)$|\s*\(k(J|cal)\)$/, '')
    const value = packedValue(row[at] ?? '', 'tr.')
    if (value === null) continue
    const isEstimate = row[at + 1] === 'Estimation' && /^[\d.]/.test(value)
    values[column] = isEstimate ? `~${value}` : value
  }
  return values
}
