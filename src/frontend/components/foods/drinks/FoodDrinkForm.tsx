import { DRINKS_SLOT } from '@/shared/config/settings/meals'
import { type ReactElement, useState } from 'react'
import { drinkEntry } from '@/frontend/utils/foods/foodEntry'
import { entryCall } from '@/frontend/services/foods/foodLogFood'
import { useFoodLog } from '@/frontend/hooks/foods/log/useFoodLog'
import { FoodFormBody } from '@/frontend/components/foods/sheet/FoodFormBody'
import { UiSheetFoot } from '@/frontend/components/ui'
import type { FoodDrinkKind } from '@/frontend/config/foods/foodDrinks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { FoodDrinkAmount } from './FoodDrinkAmount'
import { FoodDrinkFacts } from './FoodDrinkFacts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodDrinkFormProps {
  kind: FoodDrinkKind
  date: string
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodDrinkForm({ kind, date, onClose }: FoodDrinkFormProps): ReactElement {
  const { t, fmt } = useApp()
  const { isBusy, log } = useFoodLog({ date, meal: DRINKS_SLOT }, onClose)
  const [ml, setMl] = useState<number | null>(kind.sizes[1] ?? kind.sizes[0] ?? null)

  async function add(): Promise<void> {
    if (!ml) return
    const about = t('food.drinkAdded', { name: t(`drinks.kind.${kind.id}`), ml: fmt.volume(ml) })
    await log([entryCall(drinkEntry(kind, ml, date, t))], about)
  }
  return (
    <FoodFormBody>
      <FoodDrinkAmount ml={ml} sizes={kind.sizes} onChange={setMl} />
      <FoodDrinkFacts kind={kind} ml={ml ?? 0} />
      <UiSheetFoot label={t('food.log')} isOff={isBusy || !ml} onGo={add} />
    </FoodFormBody>
  )
}
