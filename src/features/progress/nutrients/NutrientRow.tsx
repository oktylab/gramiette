'use client'
import type { ReactElement } from 'react'
import { Bar, Row } from '@/components/ui'
import type { NutrientItem } from '@/contracts/nutrients'
import { useApp } from '@/page/app/useApp'
import { HelpingFoods } from './HelpingFoods'
import { knownOf } from './knownOf'
import { NutrientValue } from './NutrientValue'

interface NutrientRowProps {
  item: NutrientItem
  withFoods?: boolean
  onPick?: () => void
}

export function NutrientRow({ item, withFoods, onPick }: NutrientRowProps): ReactElement {
  const { t } = useApp()
  const { code, avg, reference } = item
  const name = t(`nutrient.${code}`)
  const way = onPick ? { onClick: onPick } : { href: `/nutrients/${code}` }
  return (
    <Row
      title={name}
      subtitle={
        withFoods && (
          <span className="clamp one">
            <HelpingFoods code={code} />
          </span>
        )
      }
      value={<NutrientValue item={item} />}
      chevron
      {...way}
    >
      {knownOf(item) === 'whole' && <Bar value={avg} max={reference} label={name} />}
    </Row>
  )
}
