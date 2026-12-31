import type { ReactElement, ReactNode } from 'react'
import { UiFold, UiRow, UiSwitch } from '@/frontend/components/ui'
import { canCopy } from '@/frontend/utils/foods/foodFacts'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodSheetFood } from '@/frontend/utils/foods/foodSheetFood'
import { FoodCheckUpdates } from './FoodCheckUpdates'
import { FoodFacts } from './FoodFacts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodAboutProps {
  food: FoodSheetFood
  isLogged: boolean
  onFood: (food: FoodSheetFood) => void
  isGuess: boolean
  onGuess: (isGuess: boolean) => void
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodAbout({ food, isLogged, onFood, isGuess, onGuess, children }: FoodAboutProps): ReactElement {
  const { t, user } = useApp()
  const { foodId, source, sourceUrl } = food
  const isOwn = source === 'user' && food.createdBy === user.id
  const isProduct = source === 'off'
  return (
    <UiFold title={t('food.about')}>
      <UiRow title={t('food.guess')}>
        <UiSwitch isOn={isGuess} onChange={onGuess} label={t('food.guess')} />
      </UiRow>
      {children}
      {!isOwn && canCopy(food) && <UiRow title={t('food.copy')} href={`/contribute?copy=${foodId}`} hasChevron />}
      {foodId && isProduct && !isLogged && <FoodCheckUpdates foodId={foodId} onUpdated={onFood} />}
      {foodId && isProduct && sourceUrl && <UiRow title={t('food.report')} href={sourceUrl} hasChevron />}
      <FoodFacts food={food} />
    </UiFold>
  )
}
