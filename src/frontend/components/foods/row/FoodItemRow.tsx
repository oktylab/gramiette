import type { ReactElement } from 'react'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodStar } from '@/frontend/hooks/foods/item/useFoodStar'
import type { FoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import type { FoodRowActs } from '@/frontend/schemas/foods/foodRow'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import { FoodRow } from './FoodRow'
import { FoodSourceMark } from './FoodSourceMark'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodItemRowProps extends FoodRowActs {
  item: FoodItem
  items: FoodItems
  isMarked?: boolean
  hasProtein?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodItemRow({ item, items, isMarked, hasProtein, ...acts }: FoodItemRowProps): ReactElement {
  const { t, fmt } = useApp()
  const star = useFoodStar(item, items.favourites)
  const { name, sub, kcal, isLeast, protein } = items.facts(item)
  const more = hasProtein && protein !== undefined ? t('food.gProtein', { g: fmt.num(protein, 0) }) : null
  return (
    <FoodRow
      name={name}
      icon={item.icon}
      pic={item.imageUrl}
      sub={
        <>
          {isMarked && <FoodSourceMark source={item.source} food={item} />}
          {more ? `${sub}, ${more}` : sub}
        </>
      }
      energy={{ kcal, isLeast }}
      swipe={star}
      {...acts}
    />
  )
}
