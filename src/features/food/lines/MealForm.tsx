'use client'
import { type ReactElement, useState } from 'react'
import { mealCall, type SavedMeal, type Where } from '@/components/food'
import { useLogTo } from '@/features/food/useLogTo'
import { WherePills } from '@/features/food/WherePills'
import { useApp } from '@/page/app/useApp'
import { isReady } from './line'
import { lineCalls } from './lineCall'
import { linesFromMeal } from './lineFrom'
import { LineList } from './LineList'
import { LinesTotal } from './LinesTotal'
import { useLines } from './useLines'

interface MealFormProps {
  meal: SavedMeal
  at: Where
  onAt?: (at: Where) => void
  onClose: () => void
}

export function MealForm({ meal, at, onAt, onClose }: MealFormProps): ReactElement {
  const { t } = useApp()
  const { label, isBusy, log } = useLogTo(at)
  const [first] = useState(() => linesFromMeal(meal))
  const list = useLines(first)
  const ready = list.lines.filter(isReady)

  // Unchanged it is logged as the meal it is, so the diary knows that it was this one.
  async function add(): Promise<void> {
    const isUnchanged = list.lines === first
    if (await log(isUnchanged ? [mealCall(meal.id, at)] : lineCalls(ready, at), meal.name)) onClose()
  }

  return (
    <div className="fform">
      <LineList list={list} date={at.date} />
      {onAt && <WherePills at={at} onChange={onAt} />}
      <div className="sheet-foot items-center">
        <LinesTotal lines={ready} />
        <button type="button" className="btn primary sm" disabled={isBusy || !ready.length} onClick={() => void add()}>
          {onAt ? t('food.log') : label}
        </button>
      </div>
    </div>
  )
}
