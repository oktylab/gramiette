import type { ReactElement } from 'react'
import { CORE_CODES } from '@/shared/enums/nutrients'
import { UiRow } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { allergenNames, sourceName } from '@/frontend/utils/foods/foodFacts'
import type { FoodSheetFood } from '@/frontend/utils/foods/foodSheetFood'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodFactsProps {
  food: FoodSheetFood
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodFacts({ food }: FoodFactsProps): ReactElement {
  const { t } = useApp()
  const { basis, license, imageUrl, imageLicense, ingredientsText, scores, sourceUrl } = food
  const { nutriscore, nova, allergens = [], traces = [] } = scores ?? {}
  const known = CORE_CODES.filter((code) => basis.nutrients[code] !== undefined).length
  return (
    <>
      <UiRow
        title={t('food.source')}
        value={sourceName(food, t)}
        href={sourceUrl ?? undefined}
        hasChevron={!!sourceUrl}
      />
      {license && <UiRow title={t('food.licence')} value={license} />}
      {imageUrl && imageLicense && <UiRow title={t('food.photo')} value={imageLicense} />}
      <UiRow title={t('food.known')} value={t('food.ofN', { n: known, all: CORE_CODES.length })} />
      {nutriscore && <UiRow title="Nutri-Score" value={nutriscore.toUpperCase()} />}
      {nova && <UiRow title="NOVA" value={`${nova}, ${t(`food.nova.${nova}`)}`} />}
      {allergens.length > 0 && <UiRow title={t('food.allergens')} value={allergenNames(allergens, t)} />}
      {traces.length > 0 && <UiRow title={t('food.mayContain')} value={allergenNames(traces, t)} />}
      {ingredientsText && <UiRow title={t('food.ingredients')} subtitle={ingredientsText} />}
    </>
  )
}
