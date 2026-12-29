'use client'
import { type ReactElement, useState } from 'react'
import { type RecipeDto, splitCall, type Where } from '@/components/food'
import { useLogTo } from '@/features/food/useLogTo'
import { WherePills } from '@/features/food/WherePills'
import { useApp } from '@/page/app/useApp'
import { isReady } from './line'
import { lineCalls } from './lineCall'
import { linesFromRecipe } from './lineFrom'
import { LineList } from './LineList'
import { LinesTotal } from './LinesTotal'
import { useLines } from './useLines'

interface SplitFormProps {
  recipe: RecipeDto
  at: Where
  onAt?: (at: Where) => void
  onClose: () => void
}

export function SplitForm({ recipe, at, onAt, onClose }: SplitFormProps): ReactElement {
  const { t } = useApp()
  const { label, isBusy, log } = useLogTo(at)
  const [first] = useState(() => linesFromRecipe(recipe))
  const list = useLines(first)
  const ready = list.lines.filter(isReady)

  // Unchanged it is logged as the recipe it is, so the diary knows that it was this one.
  async function add(): Promise<void> {
    const isUnchanged = list.lines === first
    if (await log(isUnchanged ? [splitCall(recipe.id, at)] : lineCalls(ready, at), recipe.name)) onClose()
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
