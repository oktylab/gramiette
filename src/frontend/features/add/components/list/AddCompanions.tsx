import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import type { Companion } from '@/shared/schemas/diary/diary'
import { FoodRow } from '@/frontend/components/foods/row/FoodRow'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodLog } from '@/frontend/hooks/foods/log/useFoodLog'
import { entryCall } from '@/frontend/services/foods/foodLogFood'
import type { FoodWhere } from '@/frontend/utils/foods/foodEntry'
import { tidyName } from '@/frontend/utils/format/formatFoodName'
import { diaryQueries } from '@/frontend/queries/diaryQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddCompanionsProps {
  at: FoodWhere
  onFood: (id: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddCompanions({ at, onFood }: AddCompanionsProps): ReactElement {
  const { t } = useApp()
  const { log } = useFoodLog(at)
  const { date, meal } = at
  const usual = useSuspenseQuery(diaryQueries.companions(date)).data[meal] ?? []
  const add = ({ foodId, name, amount, unit, icon, imageUrl }: Companion): Promise<boolean> =>
    log([entryCall({ date, mealSlot: meal, foodId, amount, unit, sourceKind: 'recent' })], tidyName(name), {
      icon,
      photo: imageUrl,
    })
  return (
    <>
      {usual.map((food) => (
        <FoodRow
          key={food.foodId}
          name={food.name}
          icon={food.icon}
          pic={food.imageUrl}
          sub={t('food.with', { name: food.with })}
          energy={{ kcal: food.energy ?? undefined }}
          onOpen={() => onFood(food.foodId)}
          onAdd={() => add(food)}
        />
      ))}
    </>
  )
}
