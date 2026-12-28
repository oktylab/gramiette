import type { ReactNode } from 'react'
import { useApp } from '@/page/app/useApp'
import { foodIcon } from '@/rules/foods/foodIcon'
import { FoodRow, type FoodRowProps, type SwipeAction } from './FoodRow'
import type { Item } from './items'
import { SourceMark } from './SourceMark'
import type { Items } from './useItems'

export interface ItemRowProps extends Omit<FoodRowProps, 'name' | 'icon' | 'pic' | 'sub' | 'kcal' | 'least' | 'about'> {
  item: Item
  items: Items
  /** with the small sign of where it comes from, for lists that hold more than one source */
  marked?: boolean
  /** with the protein of the amount */
  protein?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A food, a recipe or a saved meal as a FoodRow.
export function ItemRow({ item, items, marked, protein, ...row }: ItemRowProps): ReactNode {
  const { t, fmt } = useApp()
  const starred = useStar(item, items)
  const { name, sub, kcal, isLeast, protein: grams } = items.facts(item)
  const more = protein && grams !== undefined ? t('food.gProtein', { g: fmt.num(grams, 0) }) : null
  return (
    <FoodRow
      name={name}
      icon={item.kind === 'food' ? item.food.icon : foodIcon(name)}
      pic={item.kind === 'food' ? item.food.imageUrl : null}
      sub={
        <>
          {marked &&
            (item.kind === 'food' ? (
              <SourceMark source={item.food.source} food={item.food} />
            ) : (
              <SourceMark source={item.kind} />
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Only a food can be a favourite.
function useStar(item: Item, { favourites }: Items): SwipeAction | undefined {
  const { t } = useApp()
  if (item.kind !== 'food') return undefined
  const { id } = item.food
  const run = (): void => favourites.toggle(id)
  return favourites.ids.has(id)
    ? { icon: 'starFill', label: t('food.unstar'), run }
    : { icon: 'star', label: t('food.star'), run }
}
