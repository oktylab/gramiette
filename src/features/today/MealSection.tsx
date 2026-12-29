import type { ReactElement, ReactNode } from 'react'
import { LeastText } from '@/components/food'
import type { Entry } from '@/contracts/diaryEntries'
import { useApp } from '@/page/app/useApp'
import { entryAmount } from './entryAmount'
import { EntryRow } from './EntryRow'
import { MealHead } from './MealHead'
import type { Meal, Open } from './opened'

interface Props {
  date: string
  meal: Meal
  onOpen: Open
}

export function MealSection({ date, meal, onOpen }: Props): ReactElement {
  const { t, fmt } = useApp()
  const { name, entries } = meal
  function kcalOf({ nutrients: { energy }, nutrientFlags, estimated }: Entry): ReactNode {
    if (energy === undefined) return '?'
    const text = `${estimated ? '~' : ''}${fmt.energyNum(energy)}`
    return <LeastText text={text} isLeast={nutrientFlags.energy === 'partial'} />
  }
  return (
    <div className="meal" role="group" aria-label={name}>
      <MealHead date={date} meal={meal} onOpen={onOpen} />
      {entries.map((entry) => (
        <EntryRow
          key={entry.id}
          entry={entry}
          sub={[entryAmount(entry, t, fmt), entry.brand].filter(Boolean).join(', ')}
          value={kcalOf(entry)}
          onOpen={() => onOpen({ is: 'entry', entry })}
        />
      ))}
    </div>
  )
}
