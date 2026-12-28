'use client'
import type { ReactElement } from 'react'
import { LeastText } from '@/components/food'
import { Bar } from '@/components/ui'
import type { NutrientItem } from '@/contracts/nutrients'
import { nutrientAmount } from '@/features/progress/nutrientAmount'
import type { T } from '@/i18n'
import { useApp } from '@/page/app/useApp'
import { knownOf } from './knownOf'

interface AverageFigureProps {
  item: NutrientItem
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AverageFigure({ item }: AverageFigureProps): ReactElement {
  const { t, fmt } = useApp()
  const { avg, reference, unit } = item
  const known = knownOf(item)
  const amount = nutrientAmount(avg, unit, fmt)
  const doubt = doubtText(item, t)
  return (
    <>
      <div className="fig">
        {known === 'unknown' ? t('progress.unknown') : <LeastText text={amount} isLeast={known === 'atLeast'} />}
      </div>
      <div className="mt-3">{known !== 'unknown' && <Bar value={avg} max={reference} />}</div>
      <p className="small muted num mt-2">
        {t(referenceKey(item), { goal: nutrientAmount(reference, unit, fmt) })}
        {doubt && (
          <>
            <br />
            {doubt}
          </>
        )}
      </p>
    </>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function referenceKey({ own, limit }: NutrientItem): 'progress.nutr.yours' | 'progress.nutr.limit' | 'progress.of' {
  if (own) return 'progress.nutr.yours'
  return limit ? 'progress.nutr.limit' : 'progress.of'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function doubtText(item: NutrientItem, t: T): string | null {
  const { verdict, judged, coverage } = item
  if (verdict === 'collecting') return t('progress.nutr.wait', { n: judged.days, of: judged.needed })
  if (verdict === 'unknown') return t('progress.nutr.coverage', { pct: Math.round(judged.coverage * 100) })
  if (knownOf(item) === 'whole') return null
  return t('progress.nutr.coverage', { pct: Math.round(coverage * 100) })
}
