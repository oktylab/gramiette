'use client'
import { type ReactElement, useState } from 'react'
import type { RecipeDto } from '@/components/food/item/item'
import { splitCall } from '@/components/food/log/logFood'
import type { Where } from '@/components/food/log/entry'
import { useLogTo } from '@/components/food/log/useLogTo'
import { WherePills } from '@/components/food/log/WherePills'
import { useApp } from '@/page/app/useApp'
import { isReady, lineCalls, linesFromRecipe } from './line'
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
  const { label, isBusy, log } = useLogTo(at, onClose)
  const [first] = useState(() => linesFromRecipe(recipe))
  const list = useLines(first)
  const ready = list.lines.filter(isReady)

  async function add(): Promise<void> {
    const isUnchanged = list.lines === first
    await log(isUnchanged ? [splitCall(recipe.id, at)] : lineCalls(ready, at), recipe.name)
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
