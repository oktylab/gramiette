import { TFDA } from '../config/tfda'
import { recordsOfCsv } from './csv'
import { textIn } from './download'
import type { RawFood } from './packTable'
import { shortNumber } from './shortNumber'
import type { Entries } from './zip'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Row = Record<string, string>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function* tfdaFoods(download: Entries): Generator<RawFood> {
  const foods = new Map<string, { row: Row; values: RawFood['values'] }>()
  for (const row of recordsOfCsv(textIn(download, /20_2\.csv$/))) {
    const id = row['整合編號'] ?? ''
    const food = foods.get(id) ?? { row, values: {} }
    foods.set(id, food)
    const number = shortNumber(row['每100克含量']?.trim())
    if (number !== null) food.values[row['分析項'] ?? ''] = number
  }
  for (const [id, { row, values }] of foods) {
    const [name, ...also] = (row['樣品英文名稱'] ?? '').split(';').map(withoutGaps).filter(Boolean)
    if (!name) continue
    const en = name + stateOf(row, name)
    yield {
      id,
      en: en.slice(0, 1).toUpperCase() + en.slice(1),
      also,
      group: TFDA.groupNames[row['食品分類'] ?? ''],
      values,
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const withoutGaps = (text: string): string => text.trim().replace(/\s+/g, ' ')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stateOf(row: Row, name: string): string {
  const state = /樣品狀態:\s*([^;,]+)/.exec(row['內容物描述'] ?? '')?.[1]
  const isSaid = /\b(raw|cooked|boiled|fried|steamed|baked|roasted|grilled|stewed|dried|frozen|canned)\b/i.test(name)
  if (!state || isSaid) return ''
  if (state.startsWith('生')) return ', raw'
  return state.startsWith('熟') ? ', cooked' : ''
}
