import { USDA } from '../config/usda'
import { UsdaRecord } from '../schemas/publishedFiles'
import { textIn } from './download'
import type { Entries } from './zip'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function* usdaFoods(download: Entries): Generator<object> {
  const kept = new Set([...Object.values(USDA.numbers).flat(), USDA.energyInKj])
  for (const raw of recordsIn(textIn(download, /\.json$/))) {
    const food = UsdaRecord.parse(raw)
    yield {
      ...present(food, ['fdcId', 'ndbNumber', 'dataType', 'description', 'publicationDate']),
      ...(food.foodCategory ? { foodCategory: food.foodCategory } : {}),
      foodNutrients: food.foodNutrients.filter(
        ({ nutrient, amount }) => nutrient && kept.has(nutrient.id) && amount !== undefined,
      ),
      foodPortions: food.foodPortions.map((portion) => ({
        ...present(portion, ['id', 'amount', 'value', 'modifier', 'portionDescription', 'gramWeight']),
        measureUnit: { name: portion.measureUnit?.name ?? null },
      })),
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function* recordsIn(text: string): Generator<unknown> {
  let at = text.indexOf('[')
  while (at >= 0) {
    const start = text.indexOf('{', at)
    const last = endOfRecord(text, start)
    if (start < 0 || last < 0) return
    yield JSON.parse(text.slice(start, last + 1))
    at = last + 1
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function endOfRecord(text: string, start: number): number {
  const marks = new RegExp('"(?:[^"\\\\]|\\\\.)*"|[{}]', 'g')
  marks.lastIndex = start
  let depth = 0
  for (let mark = marks.exec(text); mark; mark = marks.exec(text)) {
    if (mark[0] === '{') depth += 1
    if (mark[0] === '}') depth -= 1
    if (depth === 0) return mark.index
  }
  return -1
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const present = (record: Record<string, unknown>, names: string[]): Record<string, unknown> =>
  Object.fromEntries(names.flatMap((name) => (isSaid(record[name]) ? [[name, record[name]]] : [])))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isSaid = (value: unknown): boolean => value !== undefined && value !== null && value !== ''
