import type { ReactElement } from 'react'
import { MACRO_CODES, type NutrientCode } from '@/shared/enums/nutrients'
import { NutrientAmount } from '@/frontend/components/nutrients/NutrientAmount'
import { UiBar } from '@/frontend/components/ui'
import { NUTRIENT_MACRO_COLOR } from '@/frontend/config/nutrients/nutrient'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { NutrientEaten } from '@/frontend/utils/nutrients/nutrientIsUnknown'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayDetailRowProps {
  name: string
  code: NutrientCode
  eaten: NutrientEaten
  goal?: number | undefined
  most?: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayDetailRow({ name, code, eaten, goal, most = goal }: TodayDetailRowProps): ReactElement {
  const { t, fmt } = useApp()
  const macro = MACRO_CODES.find((other) => other === code)
  return (
    <div className="flex flex-wrap justify-between gap-x-12 gap-y-6 py-9">
      <span>{name}</span>
      <span className="tabular-nums">
        <NutrientAmount eaten={eaten} code={code} show={(amount) => fmt.nutrient(code, amount)} />
        {goal ? (
          <small className="text-14 text-label-2"> {t('today.of', { goal: fmt.nutrient(code, goal) })}</small>
        ) : null}
      </span>
      {!!most && (
        <UiBar
          isThin
          as={<div className="basis-full" />}
          value={eaten.totals[code] ?? 0}
          max={most}
          color={macro && NUTRIENT_MACRO_COLOR[macro]}
        />
      )}
    </div>
  )
}
