'use client'
import { type ReactElement, useState } from 'react'
import { sheetFoodFromFood } from '@/components/food'
import { ErrorBox } from '@/components/ui'
import { foods } from '@/contracts/foods'
import { nutrients } from '@/contracts/nutrients'
import type { DriCode, SourcePortion } from '@/domain/nutrients'
import { FoodSheet } from '@/features/food'
import { ask } from '@/page/api/ask'
import { useAnswer } from '@/page/api/useAnswer'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { errorText } from '@/page/format/errorText'
import { mealAt } from '@/rules/meals/mealTimes'
import { EatenFoods } from './EatenFoods'
import { RichFoods } from './RichFoods'

interface NutrientFoodsProps {
  code: DriCode
}

// Which foods bring a nutrient. A tap opens the food, ready to be logged for today.
export function NutrientFoods({ code }: NutrientFoodsProps): ReactElement {
  const { t, user } = useApp()
  const [per, setPer] = useState<SourcePortion>('100g')
  const [food, setFood] = useState<Parameters<typeof FoodSheet>[0]['food']>(null)
  const today = localISO()
  const { data, error, reload } = useAnswer(nutrients.sources, { query: { nutrient: code, per, date: today } })

  async function open(id: string): Promise<void> {
    try {
      const answer = await ask(foods.get, { params: { id } })
      setFood(sheetFoodFromFood(answer.food))
    } catch (failure) {
      toast(errorText(failure, t), { bad: true })
    }
  }

  return (
    <>
      {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} />}
      {data && data.mine.length > 0 && <EatenFoods foods={data.mine} unit={data.unit} onOpen={(id) => void open(id)} />}
      {data && data.catalogue.length > 0 && (
        <RichFoods foods={data.catalogue} unit={data.unit} per={per} onPer={setPer} onOpen={(id) => void open(id)} />
      )}
      <FoodSheet
        open={!!food}
        onClose={() => setFood(null)}
        food={food}
        date={today}
        meal={mealAt(user.settings)}
        sourceKind="search"
      />
    </>
  )
}
