import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { foodIcon } from '@/rules/foods/foodIcon'
import { FoodRow, type FoodRowProps } from './FoodRow'
import type { Item } from '@/components/food/item/items'
import { SourceMark } from './SourceMark'
import type { Items } from '@/components/food/item/useItems'
import { useStar } from './useStar'

export interface ItemRowProps extends Omit<FoodRowProps, 'name' | 'icon' | 'pic' | 'sub' | 'kcal' | 'least' | 'about'> {
  item: Item
  items: Items
  /** with the small sign of where it comes from, for lists that hold more than one source */
  marked?: boolean
  /** with the protein of the amount */
  protein?: boolean
}

// A food or a recipe as a FoodRow.
export function ItemRow({ item, items, marked, protein, ...row }: ItemRowProps): ReactElement {
  const { t, fmt } = useApp()
  const starred = useStar(item, items)
  const { name, sub, kcal, isLeast, protein: grams } = items.facts(item)
  const more = protein && grams !== undefined ? t('food.gProtein', { g: fmt.num(grams, 0) }) : null
  return (
    <FoodRow
      name={name}
      icon={item.kind === 'food' ? item.food.icon : (item.recipe.icon ?? foodIcon(name))}
      pic={item.kind === 'food' ? item.food.imageUrl : null}
      sub={
        <>
          {marked &&
            (item.kind === 'food' ? (
              <SourceMark source={item.food.source} food={item.food} />
            ) : (
              <SourceMark source="recipe" />
            ))}
          {more ? `${sub}, ${more}` : sub}
        </>
      }
      kcal={kcal}
      least={isLeast}
      swipe={starred}
      {...row}
    />
  )
}
