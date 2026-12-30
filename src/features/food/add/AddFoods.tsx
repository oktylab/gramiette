import { type ReactElement, useState } from 'react'
import { Later } from '@/components/ui'
import { useItems, type Where } from '@/components/food'
import { SplitSheet } from '@/features/food/lines/SplitSheet'
import { FoodSheet } from '@/features/food/sheet/FoodSheet'
import { AddField } from './AddField'
import { LastSearches } from './LastSearches'
import { AddList } from './list/AddList'
import { OtherLogs } from './other/OtherLogs'
import { QuickSheet } from './quick/QuickSheet'
import { useOpened } from './useOpened'
import { useSearching } from './useSearching'

export function AddFoods({ at, words }: { at: Where; words: string }): ReactElement {
  const items = useItems()
  const { food, split, foundBy, open, close } = useOpened(items)
  const { search, field, isSearching, begin, leave } = useSearching(words)
  const [isQuick, setQuick] = useState(false)
  return (
    <div className="fadd">
      <AddField ref={field} at={at} search={search} isSearching={isSearching} onOpen={begin} onLeave={leave} />
      {!isSearching && !search.active && <OtherLogs date={at.date} />}
      {isSearching && !search.active && (
        <Later>
          <LastSearches onSearch={search.setQ} />
        </Later>
      )}
      <AddList {...{ at, search, items }} onOpen={open} onQuick={() => setQuick(true)} />
      <FoodSheet open={!!food} placed food={food} date={at.date} meal={at.meal} sourceKind={foundBy} onClose={close} />
      <SplitSheet recipe={split} at={at} onClose={close} />
      <QuickSheet open={isQuick} onClose={() => setQuick(false)} at={at} name={search.text} />
    </div>
  )
}
