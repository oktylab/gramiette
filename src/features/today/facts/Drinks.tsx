'use client'
import { type ReactElement, useState } from 'react'
import { Bar, Menu } from '@/components/ui'
import { diary } from '@/contracts/diary'
import { targets } from '@/contracts/targets'
import { DrinkSheet } from '@/components/food/drinks/DrinkSheet'
import type { Open } from '@/features/today/day/opened'
import { useData } from '@/page/api/useData'
import { useApp } from '@/page/app/useApp'
import { DrinkList } from './DrinkList'
import { FactPic } from './FactPic'
import { useWater } from './useWater'

interface DrinksProps {
  date: string
  onOpen: Open
}

export function Drinks({ date, onOpen }: DrinksProps): ReactElement {
  const { t, fmt } = useApp()
  const { ml, entries } = useData(diary.day, { params: { date } }).drinks
  const goal = useData(targets.get, { query: { date } }).current?.water
  const [sheet, setSheet] = useState<'add' | 'list' | null>(null)
  const pour = useWater(date)
  const close = (): void => setSheet(null)
  const glasses = fmt.glasses.map((size) => ({
    icon: 'glass',
    label: t('today.drinks.glass', { ml: fmt.volume(size) }),
    onClick: () => void pour(size),
  }))
  const other = { icon: 'cup', label: t('today.drinks.other'), onClick: () => setSheet('add') }
  return (
    <section className="drinks">
      <div className="fact-h">
        <FactPic name="drop" />
        <button type="button" className="drinks-b" disabled={!entries.length} onClick={() => setSheet('list')}>
          <span className="meal-n">{t('today.drinks')}</span>
          <span className="meal-v num">
            {goal ? t('today.vOf', { v: fmt.litres(ml), goal: fmt.litres(goal) }) : fmt.litres(ml)}
          </span>
          {!!goal && <Bar value={ml} max={goal} label={t('today.drinks')} />}
        </button>
        <Menu className="iconbtn plus" icon="plus" label={t('today.drinks.other')} items={[...glasses, other]} />
      </div>
      <DrinkSheet open={sheet === 'add'} onClose={close} date={date} />
      <DrinkList isOpen={sheet === 'list' && entries.length > 0} onClose={close} entries={entries} onOpen={onOpen} />
    </section>
  )
}
