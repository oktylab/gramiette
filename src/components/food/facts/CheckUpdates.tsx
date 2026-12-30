'use client'
import { type ReactElement, useState } from 'react'
import { type SheetFood, sheetFoodFromFood } from '@/components/food/item/sheetFood'
import { Row } from '@/components/ui'
import { foods } from '@/contracts/foods'
import { type FoodCheck, foodUpdates } from '@/contracts/foodUpdates'
import { invalidate } from '@/page/api/invalidate'
import { ask } from '@/page/api/request'
import { useSave } from '@/page/api/useSave'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { NewValues } from './NewValues'

interface CheckUpdatesProps {
  foodId: string
  onUpdated: (food: SheetFood) => void
}

export function CheckUpdates({ foodId, onUpdated }: CheckUpdatesProps): ReactElement {
  const { t } = useApp()
  const { saving, save } = useSave()
  const [changes, setChanges] = useState<FoodCheck['changes'] | null>(null)
  const sent = { params: { id: foodId } }

  const check = (): Promise<void> =>
    save(async () => {
      const found = await ask(foodUpdates.check, sent)
      if (found.status === 'same') toast(t('food.upToDate'))
      else if (found.status === 'gone') toast(t('food.gone'))
      else setChanges(found.changes)
    })
  const take = (): Promise<void> =>
    save(async () => {
      const { food } = await ask(foodUpdates.save, sent)
      invalidate(foods)
      setChanges(null)
      onUpdated(sheetFoodFromFood(food))
      toast(t('food.updated'))
    })

  return (
    <>
      <Row
        title={t(saving && !changes ? 'food.checking' : 'food.check')}
        onClick={saving ? undefined : () => void check()}
      />
      <NewValues changes={changes} isBusy={saving} onKeepOld={() => setChanges(null)} onUse={() => void take()} />
    </>
  )
}
