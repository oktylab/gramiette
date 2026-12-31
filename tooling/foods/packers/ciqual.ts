import { textIn } from './download'
import { plainText } from './plainText'
import type { RawFood } from './packTable'
import type { Entries } from './zip'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Fields = Partial<Record<string, string>>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ciqualFoods(download: Entries): RawFood[] {
  const groups = groupsIn(download)
  const foods = new Map<string, RawFood>()
  for (const food of recordsIn(download, 'alim')) {
    const { alim_code: code = '', alim_nom_fr: fr = '', alim_nom_eng: en = '' } = food
    const group = groups.get(groupKey(food)) ?? null
    foods.set(code, { code, fr: withoutGaps(fr), en: withoutGaps(en), group, values: {} })
  }
  for (const { alim_code: code = '', const_code: column = '', teneur = '-' } of recordsIn(download, 'compo')) {
    const food = foods.get(code)
    if (food && teneur !== '-') food.values[column] = teneur.replace(',', '.')
  }
  return [...foods.values()]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function groupsIn(download: Entries): Map<string, string> {
  const groups = new Map<string, string>()
  for (const group of recordsIn(download, 'alim_grp')) {
    const { alim_grp_nom_eng: whole = '', alim_ssgrp_nom_eng: part = '' } = group
    groups.set(groupKey(group), part === '' || part === '-' ? whole : part)
  }
  return groups
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const groupKey = ({ alim_grp_code: whole, alim_ssgrp_code: part }: Fields): string => `${whole} ${part}`

const withoutGaps = (text: string): string => text.trim().replace(/\s+/g, ' ')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function* recordsIn(download: Entries, kind: string): Generator<Fields> {
  const tag = kind.toUpperCase()
  const text = textIn(download, new RegExp(`(^|/)${kind}_2[^/]*\\.xml$`))
  for (const [, body = ''] of text.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g'))) {
    const fields = [...body.matchAll(/<(\w+)>([\s\S]*?)<\/\1>/g)]
    yield Object.fromEntries(fields.map(([, name = '', value = '']) => [name, plainText(value).trim()]))
  }
}
