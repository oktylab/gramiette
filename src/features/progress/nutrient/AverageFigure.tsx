'use client'
import type { ReactElement } from 'react'
import { LeastText } from '@/components/nutrients/LeastText'
import { Bar } from '@/components/ui'
import type { NutrientItem } from '@/contracts/nutrients'
import { nutrientAmount } from '@/features/progress/amounts/amountColumns'
import { knownOf } from '@/features/progress/nutrients/knownOf'
import { useApp } from '@/page/app/useApp'
import { doubtText, referenceKey } from './doubtText'

interface AverageFigureProps {
  item: NutrientItem
}

export function AverageFigure({ item }: AverageFigureProps): ReactElement {
  const { t, fmt } = useApp()
  const { avg, reference, unit } = item
  const known = knownOf(item)
  const goal = nutrientAmount(reference, unit, fmt)
  const doubt = doubtText(item, t)
  return (
    <>
      <div className="fig">
        {known === 'unknown' ? goal : <LeastText text={nutrientAmount(avg, unit, fmt)} isLeast={known === 'atLeast'} />}
      </div>
      {known !== 'unknown' && (
        <>
          <div className="mt-3">
            <Bar value={avg} max={reference} />
          </div>
          <p className="small muted num mt-2">{t(referenceKey(item), { goal })}</p>
        </>
      )}
      {doubt && <p className="small muted num mt-1">{doubt}</p>}
    </>
  )
}
