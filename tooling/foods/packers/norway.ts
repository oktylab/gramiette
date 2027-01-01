import { NorwayFoods, NorwayGroups } from '../schemas/publishedFiles'
import { jsonIn } from './download'
import type { RawFood } from './packTable'
import { shortNumber } from './shortNumber'
import type { Entries } from './zip'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function* norwayFoods(download: Entries): Generator<RawFood> {
  const { foodGroups } = NorwayGroups.parse(jsonIn(download, /food-groups-en\.json$/))
  const groups = new Map(foodGroups.map((group) => [group.foodGroupId, group]))
  const local = new Map(
    NorwayFoods.parse(jsonIn(download, /foods-nb\.json$/)).foods.map(({ foodId, foodName }) => [foodId, foodName]),
  )
  for (const food of NorwayFoods.parse(jsonIn(download, /foods-en\.json$/)).foods) {
    let group = groups.get(food.foodGroupId)
    while (group?.parentId && groups.has(group.parentId)) group = groups.get(group.parentId)
    const values: RawFood['values'] = { kcal: null }
    for (const { nutrientId, quantity } of food.constituents) values[nutrientId] = shortNumber(quantity)
    const portions = food.portions.filter(({ unit, quantity }) => unit === 'g' && quantity > 0)
    yield {
      id: food.foodId,
      en: food.foodName,
      nb: local.get(food.foodId),
      group: group?.name,
      portions: portions.map(({ portionName, quantity }) => [portionName, quantity]),
      link: food.uri,
      values: { ...values, kcal: shortNumber(food.calories.quantity) },
    }
  }
}
