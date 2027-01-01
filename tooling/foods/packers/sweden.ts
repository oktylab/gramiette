import { SwedenFoods, SwedenValues } from '../schemas/publishedFiles'
import { jsonIn } from './download'
import type { RawFood } from './packTable'
import { shortNumber } from './shortNumber'
import type { Entries } from './zip'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function* swedenFoods(download: Entries): Generator<RawFood> {
  const { livsmedel: swedish } = SwedenFoods.parse(jsonIn(download, /foods-sv\.json$/))
  const local = new Map(swedish.map(({ nummer, namn }) => [nummer, namn]))
  for (const { nummer, namn } of SwedenFoods.parse(jsonIn(download, /foods-en\.json$/)).livsmedel) {
    const values: RawFood['values'] = {}
    const stated = SwedenValues.parse(jsonIn(download, new RegExp(`(^|/)values/${nummer}\\.json$`)))
    for (const { varde, viktGram, enhet, euroFIRkod, vardetypkod } of stated) {
      const number = viktGram === 100 ? shortNumber(varde) : null
      if (number === null) continue
      const column = enhet === 'kcal' || enhet === 'kJ' ? enhet : euroFIRkod
      if (vardetypkod === 'TR') values[column] = 'traces'
      else values[column] = vardetypkod === 'BL' ? `<${number}` : number
    }
    yield { id: String(nummer), en: namn, sv: local.get(nummer), values }
  }
}
