import type { ReactElement, ReactNode } from 'react'
import { LeastText } from '@/components/food'
import { Bar } from '@/components/ui'
import type { DiaryDay } from '@/contracts/diary'
import type { Entry } from '@/contracts/diaryEntries'
import { useApp } from '@/page/app/useApp'
import { EatenAmount } from './EatenAmount'
import { entryAmount } from './entryAmount'
import { EntryRow } from './EntryRow'
import { FoodLine } from './FoodLine'
import { MealHead } from './MealHead'
import type { Meal, Open } from './opened'
import { useCopyFood } from './useCopyFood'

interface Props {
  date: string
  meal: Meal
  /** the share of the day this meal is meant to have, kcal */
  goal: number | null
  before: DiaryDay | undefined
  onOpen: Open
}

export function MealSection({ date, meal, goal, before, onOpen }: Props): ReactElement {
  const { t, fmt } = useApp()
  const copy = useCopyFood()
  const { id, name, entries, subtotal } = meal
  const again = entries.length ? undefined : before?.meals.find((other) => other.id === id && other.entries.length > 0)
  function kcalOf({ nutrients: { energy }, nutrientFlags, estimated }: Entry): ReactNode {
    if (energy === undefined) return '?'
    const text = `${estimated ? '~' : ''}${fmt.energyNum(energy)}`
    return <LeastText text={text} isLeast={nutrientFlags.energy === 'partial'} />
  }
  return (
    <div className="meal" role="group" aria-label={name}>
      <MealHead date={date} meal={meal} goal={goal} onOpen={onOpen} />
      {goal !== null && entries.length > 0 && (
        <div className="px-[18px] pb-1">
          <Bar size="thin" value={subtotal.totals.energy ?? 0} max={goal} />
        </div>
      )}
      {entries.map((entry) => (
        <EntryRow
          key={entry.id}
          entry={entry}
          sub={[entryAmount(entry, t, fmt), entry.brand].filter(Boolean).join(', ')}
          value={kcalOf(entry)}
          onOpen={() => onOpen({ is: 'entry', entry })}
        />
      ))}
      {before && again && (
        <FoodLine
          isOffer
          name={t('today.again')}
          value={
            again.subtotal.totals.energy === undefined ? null : (
              <EatenAmount eaten={again.subtotal} code="energy" show={fmt.energyNum} />
            )
          }
          onClick={() => void copy([{ fromDate: before.date, toDate: date, fromMeal: id, toMeal: id }], name)}
        />
      )}
    </div>
  )
}
