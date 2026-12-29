'use client'
import type { ReactElement, ReactNode } from 'react'
import { LeastText } from '@/components/food'
import { Bar, Row } from '@/components/ui'
import type { NutrientItem } from '@/contracts/nutrients'
import { type App, useApp } from '@/page/app/useApp'
import { nutrientAmount } from '@/features/progress/nutrientAmount'
import { knownOf } from './knownOf'

interface NutrientRowProps {
  item: NutrientItem
  /** without it the row leads to a page of its own */
  onPick?: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function NutrientRow({ item, onPick }: NutrientRowProps): ReactElement {
  const { t, fmt } = useApp()
  const { code, avg, reference } = item
  const name = t(`nutrient.${code}`)
  const way = onPick ? { onClick: onPick } : { href: `/nutrients/${code}` }
  return (
    <Row title={name} value={valueOf(item, { t, fmt })} chevron {...way}>
      {knownOf(item) === 'whole' && <Bar value={avg} max={reference} label={name} />}
    </Row>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function valueOf(item: NutrientItem, { t, fmt }: Pick<App, 't' | 'fmt'>): ReactNode {
  const { avg, reference, unit } = item
  const known = knownOf(item)
  // Before anything is logged it says what a day asks for.
  if (!item.judged.days) return t('progress.of', { goal: nutrientAmount(reference, unit, fmt) })
  if (known === 'unknown') return t('progress.unknown')
  if (known === 'atLeast') return <LeastText text={nutrientAmount(avg, unit, fmt)} isLeast />
  const amount = (value: number): string => fmt.num(value, value < 10 ? 1 : 0)
  return t('progress.nutr.of', { v: amount(avg), goal: amount(reference), unit })
}
