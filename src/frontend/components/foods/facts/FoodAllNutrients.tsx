import { useSuspenseQueries } from '@tanstack/react-query'
import { type ReactElement, useDeferredValue } from 'react'
import { UiFold } from '@/frontend/components/ui'
import { CORE_CODES, NUTRIENT_CODES } from '@/shared/enums/nutrients'
import type { NutrientFlags, NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import { useApp } from '@/frontend/hooks/app/useApp'
import { FoodNutrientLine } from './FoodNutrientLine'
import { dayGoal, displayOrder } from '@/frontend/utils/foods/foodNutrientOrder'
import { energyQueries } from '@/frontend/queries/energyQueries'
import { nutrientQueries } from '@/frontend/queries/nutrientQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodAllNutrientsProps {
  nutrients: NutrientMap
  flags?: NutrientFlags | undefined
  date: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodAllNutrients({ nutrients, flags, date }: FoodAllNutrientsProps): ReactElement {
  const { t } = useApp()
  const asked = useDeferredValue(date)
  const [plan, needs] = useSuspenseQueries({ queries: [energyQueries.targets(asked), nutrientQueries.needs(asked)] })
  const day = { targets: plan.data.current, needs: needs.data }
  const codes = NUTRIENT_CODES.filter(
    (code) => code !== 'water' && (nutrients[code] !== undefined || CORE_CODES.some((core) => core === code)),
  )
  return (
    <UiFold title={t('food.nutrients')}>
      <dl className="px-bleed pb-10">
        {displayOrder(codes).map((code) => (
          <FoodNutrientLine
            key={code}
            code={code}
            value={nutrients[code]}
            flag={flags?.[code]}
            goal={dayGoal(code, day)}
          />
        ))}
      </dl>
    </UiFold>
  )
}
