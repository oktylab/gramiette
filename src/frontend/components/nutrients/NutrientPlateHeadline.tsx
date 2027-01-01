import type { ReactElement } from 'react'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { NutrientPlateFigure } from '@/frontend/utils/nutrients/nutrientArcs'
import type { NutrientEaten } from '@/frontend/utils/nutrients/nutrientIsUnknown'
import { NutrientAmount } from './NutrientAmount'
import { NutrientPlateNumber } from './NutrientPlateNumber'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface NutrientPlateHeadlineProps {
  headline: NutrientPlateFigure
  eaten: NutrientEaten
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function NutrientPlateHeadline({ headline, eaten }: NutrientPlateHeadlineProps): ReactElement {
  const { t, fmt } = useApp()
  const { shows, kcal, isOnTarget } = headline
  const isSum = shows === 'eaten'
  if (isOnTarget)
    return (
      <span className="grid text-[min(1.5rem,7.6cqi)] leading-1.15 font-760 tracking-25 text-balance">
        {t('today.onTarget')}
      </span>
    )
  return (
    <NutrientPlateNumber note={t(`today.${shows}`, { unit: fmt.energyUnit })}>
      {isSum ? <NutrientAmount eaten={eaten} code="energy" show={fmt.energyNum} /> : fmt.energyNum(kcal)}
    </NutrientPlateNumber>
  )
}
