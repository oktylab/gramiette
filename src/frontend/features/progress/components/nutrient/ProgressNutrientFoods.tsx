import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query'
import { type ReactElement, useState, useDeferredValue } from 'react'
import { sheetFoodFromFood } from '@/frontend/utils/foods/foodSheetFood'
import type { DriCode, SourcePortion } from '@/shared/enums/nutrients'
import { FoodSheet } from '@/frontend/components/foods/sheet/FoodSheet'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { apiErrorText } from '@/frontend/services/api/apiErrorText'
import { mealAt } from '@/frontend/utils/foods/foodMealTimes'
import { ProgressEatenFoods } from './ProgressEatenFoods'
import { ProgressRichFoods } from './ProgressRichFoods'
import { foodQueries } from '@/frontend/queries/foodQueries'
import { nutrientQueries } from '@/frontend/queries/nutrientQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressNutrientFoodsProps {
  code: DriCode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressNutrientFoods({ code }: ProgressNutrientFoodsProps): ReactElement {
  const { t, user } = useApp()
  const client = useQueryClient()
  const [per, setPer] = useState<SourcePortion>('100g')
  const [food, setFood] = useState<Parameters<typeof FoodSheet>[0]['food']>(null)
  const today = clockCalendar.localISO()
  const { mine, catalogue, unit } = useSuspenseQuery(
    nutrientQueries.sources(code, { per: useDeferredValue(per), date: today }),
  ).data

  function open(id: string): void {
    client.query(foodQueries.get(id)).then(
      ({ item }) => setFood(sheetFoodFromFood(item)),
      (error: unknown) => noticeToasts.show(apiErrorText(error, t), { bad: true }),
    )
  }

  return (
    <>
      {mine.length > 0 && <ProgressEatenFoods foods={mine} unit={unit} onOpen={open} />}
      {catalogue.length > 0 && (
        <ProgressRichFoods foods={catalogue} unit={unit} per={per} onPickPer={setPer} onOpen={open} />
      )}
      <FoodSheet
        isOpen={!!food}
        onClose={() => setFood(null)}
        food={food}
        date={today}
        meal={mealAt(user.settings)}
        sourceKind="search"
      />
    </>
  )
}
