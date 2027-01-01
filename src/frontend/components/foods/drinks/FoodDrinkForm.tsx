import { DRINKS_SLOT } from '@/shared/config/settings/meals'
import { type ReactElement, useState } from 'react'
import { drinkEntry } from '@/frontend/utils/foods/foodEntry'
import { entryCall } from '@/frontend/services/foods/foodLogFood'
import { useFoodLog } from '@/frontend/hooks/foods/log/useFoodLog'
import { FoodFormBody } from '@/frontend/components/foods/sheet/FoodFormBody'
import { UiSheetFoot } from '@/frontend/components/ui'
import { FOOD_DRINK_WATER } from '@/frontend/config/foods/foodDrinks'
import { usualMl } from '@/frontend/utils/foods/foodDrinkFacts'
import { useApp } from '@/frontend/hooks/app/useApp'
import { FoodDrinkAmount } from './FoodDrinkAmount'
import { FoodDrinkFacts } from './FoodDrinkFacts'
import { FoodDrinkGrid } from './FoodDrinkGrid'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodDrinkFormProps {
  date: string
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodDrinkForm({ date, onClose }: FoodDrinkFormProps): ReactElement {
  const { t, fmt } = useApp()
  const { isBusy, log } = useFoodLog({ date, meal: DRINKS_SLOT }, onClose)
  const [drink, setDrink] = useState({ kind: FOOD_DRINK_WATER, ml: usualMl(FOOD_DRINK_WATER) })
  const { kind, ml } = drink

  async function add(): Promise<void> {
    if (!ml) return
    const about = t('food.drinkAdded', { name: t(`drinks.kind.${kind.id}`), ml: fmt.volume(ml) })
    await log([entryCall(drinkEntry(kind, ml, date, t))], about, { icon: kind.icon, photo: null })
  }

  return (
    <FoodFormBody>
      <FoodDrinkGrid value={kind} onPick={(next) => setDrink({ kind: next, ml: usualMl(next) })} />
      <div className="grid gap-12">
        <FoodDrinkAmount key={kind.id} ml={ml} sizes={kind.sizes} onChange={(next) => setDrink({ kind, ml: next })} />
        <FoodDrinkFacts kind={kind} ml={ml ?? 0} />
      </div>
      <UiSheetFoot label={t('food.log')} isOff={isBusy || !ml} onGo={add} />
    </FoodFormBody>
  )
}
