'use client'
import type { ReactElement } from 'react'
import { Bar, Row } from '@/components/ui'
import type { NutrientItem } from '@/contracts/nutrients'
import { useApp } from '@/page/app/useApp'
import { knownOf } from '@/features/progress/nutrients/detail/knownOf'
import { NutrientValue } from './NutrientValue'

interface NutrientRowProps {
  item: NutrientItem
  /** without it the row leads to a page of its own */
  onPick?: () => void
}

export function NutrientRow({ item, onPick }: NutrientRowProps): ReactElement {
  const { t } = useApp()
  const { code, avg, reference } = item
  const name = t(`nutrient.${code}`)
  const way = onPick ? { onClick: onPick } : { href: `/nutrients/${code}` }
  return (
    <Row title={name} value={<NutrientValue item={item} />} chevron {...way}>
      {knownOf(item) === 'whole' && <Bar value={avg} max={reference} label={name} />}
    </Row>
  )
}
