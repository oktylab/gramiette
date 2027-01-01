import Skeleton from 'react-loading-skeleton'
import type { MacroTargets } from '@/shared/schemas/energy/targets'
import type { ReactElement } from 'react'
import type { NutrientEaten } from '@/frontend/utils/nutrients/nutrientIsUnknown'
import { NutrientAmount } from '@/frontend/components/nutrients/NutrientAmount'
import { MACRO_CODES } from '@/shared/enums/nutrients'
import { useApp } from '@/frontend/hooks/app/useApp'
import { NUTRIENT_NAME_LOOKS } from '@/frontend/config/nutrients/nutrientPlate'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface NutrientPlateMacrosProps {
  eaten?: NutrientEaten | undefined
  targets: MacroTargets | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function NutrientPlateMacros({ eaten, targets }: NutrientPlateMacrosProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <span className="grid min-w-0 flex-[1_1_6rem] gap-16">
      {MACRO_CODES.map((code) => {
        const goal = targets?.[code]
        return (
          <span key={code} className="grid min-w-0">
            <span className={uiLooks('font-650', NUTRIENT_NAME_LOOKS[code])}>
              {eaten ? t(`nutrient.${code}`) : <Skeleton width="4em" />}
            </span>
            <span className="text-15 whitespace-nowrap text-label-2 tabular-nums">
              {eaten ? (
                <>
                  <b className="font-700">
                    <NutrientAmount eaten={eaten} code={code} show={(value) => fmt.num(value, 0)} />
                  </b>{' '}
                  {goal === undefined ? 'g' : t('today.ofGrams', { goal: fmt.num(goal, 0) })}
                </>
              ) : (
                <Skeleton width="6em" />
              )}
            </span>
          </span>
        )
      })}
    </span>
  )
}
