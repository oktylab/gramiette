'use client'
import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import type { NutrientItem } from '@/contracts/nutrients'
import { nutrientAmount } from '@/features/progress/nutrientAmount'
import { useApp } from '@/page/app/useApp'

interface NutrientExtrasProps {
  item: NutrientItem
}

export function NutrientExtras({ item }: NutrientExtrasProps): ReactElement | null {
  const { t, fmt } = useApp()
  const { avgSupp, ul, ulScope, unit } = item
  if (!avgSupp && ul === null) return null
  return (
    <div className="sect-b">
      {avgSupp > 0 && <Row title={t('progress.nutr.supplements')} value={nutrientAmount(avgSupp, unit, fmt)} />}
      {ul !== null && (
        <Row
          title={t('progress.nutr.ul')}
          subtitle={ulScope === 'total' ? undefined : t('progress.nutr.ul.supplements')}
          value={nutrientAmount(ul, unit, fmt)}
        />
      )}
    </div>
  )
}
