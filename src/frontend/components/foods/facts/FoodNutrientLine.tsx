import type { ReactElement } from 'react'
import type { NutrientCode } from '@/shared/enums/nutrients'
import type { NutrientFlags } from '@/shared/schemas/nutrients/nutrientMap'
import { NutrientLeastText } from '@/frontend/components/nutrients/NutrientLeastText'
import { useApp } from '@/frontend/hooks/app/useApp'
import { isPart } from '@/frontend/utils/foods/foodNutrientOrder'
import { FoodNutrientFact } from './FoodNutrientFact'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodNutrientLineProps {
  code: NutrientCode
  value?: number | undefined
  flag?: NutrientFlags[NutrientCode] | undefined
  goal?: number | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodNutrientLine({ code, value, flag, goal }: FoodNutrientLineProps): ReactElement {
  const { t, fmt } = useApp()
  const about = flag === 'estimated' ? '~' : ''
  return (
    <FoodNutrientFact code={code} isPart={isPart(code)}>
      {value === undefined ? (
        <dd className="flex-none text-end text-label-2">{t('food.notStated')}</dd>
      ) : (
        <>
          <dd className="flex-none text-end tabular-nums">
            {flag === 'trace' ? (
              t('food.trace')
            ) : (
              <NutrientLeastText text={about + fmt.nutrient(code, value)} isLeast={flag === 'partial'} />
            )}
          </dd>
          <dd className="w-[4.2em] flex-none text-end text-label-2 tabular-nums">
            {goal ? `${fmt.num((value / goal) * 100, 0)} %` : ''}
          </dd>
        </>
      )}
    </FoodNutrientFact>
  )
}
