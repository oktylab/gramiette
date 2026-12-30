'use client'
import { DRINKS_SLOT } from '@/domain/entries'
import { type ReactElement, useState } from 'react'
import { drinkEntry } from '@/components/food/log/entry'
import { entryCall } from '@/components/food/log/logFood'
import { useLogTo } from '@/components/food/log/useLogTo'
import { SheetFoot } from '@/components/ui'
import type { DrinkKind } from '@/config/drinks'
import { useApp } from '@/page/app/useApp'
import { DrinkAmount } from './DrinkAmount'
import { DrinkFacts } from './DrinkFacts'

interface DrinkFormProps {
  kind: DrinkKind
  date: string
  onClose: () => void
}

export function DrinkForm({ kind, date, onClose }: DrinkFormProps): ReactElement {
  const { t, fmt } = useApp()
  const { isBusy, log } = useLogTo({ date, meal: DRINKS_SLOT }, onClose)
  const [ml, setMl] = useState<number | null>(kind.sizes[1] ?? kind.sizes[0] ?? null)

  async function add(): Promise<void> {
    if (!ml) return
    const about = t('food.drinkAdded', { name: t(`drinks.kind.${kind.id}`), ml: fmt.volume(ml) })
    await log([entryCall(drinkEntry(kind, ml, date, t))], about)
  }
  return (
    <div className="fform">
      <DrinkAmount ml={ml} sizes={kind.sizes} onChange={setMl} />
      <DrinkFacts kind={kind} ml={ml ?? 0} />
      <SheetFoot label={t('food.log')} isOff={isBusy || !ml} onGo={add} />
    </div>
  )
}
