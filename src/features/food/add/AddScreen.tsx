'use client'
import { type ReactElement, useState } from 'react'
import { useItems } from '@/components/food'
import { SplitSheet } from '@/features/food/lines/SplitSheet'
import { FoodSheet } from '@/features/food/sheet/FoodSheet'
import { useWhere } from '@/features/food/useWhere'
import { useWide } from '@/page/app/useWide'
import { AddField } from './AddField'
import { AddHead } from './AddHead'
import { AddList } from './list/AddList'
import { AddPane } from './AddPane'
import { LastSearches } from './LastSearches'
import { QuickSheet } from './quick/QuickSheet'
import { useOpened } from './useOpened'
import { useSearching } from './useSearching'

export function AddScreen(): ReactElement {
  const [at, setAt] = useWhere()
  const isWide = useWide()
  const items = useItems()
  const { food, split, foundBy, open, close } = useOpened(items)
  const { search, field, isSearching, begin, leave } = useSearching()
  const [isQuick, setQuick] = useState(false)
  const showsSearches = isSearching && !search.active && !isWide
  const form = { food, date: at.date, meal: at.meal, sourceKind: foundBy, onClose: close }

  return (
    <>
      <AddHead at={at} onAt={setAt} />
      <div className="cols fadd">
        <div className="col !gap-0">
          <AddField ref={field} at={at} search={search} isSearching={isSearching} onOpen={begin} onLeave={leave} />
          {showsSearches ? (
            <LastSearches onSearch={search.setQ} />
          ) : (
            <AddList {...{ at, search, items }} onOpen={open} onQuick={() => setQuick(true)} />
          )}
        </div>
        {isWide && <AddPane {...form} onSearch={search.setQ} />}
      </div>
      {!isWide && <FoodSheet open={!!food} placed {...form} />}
      <SplitSheet recipe={split} at={at} onClose={close} />
      <QuickSheet open={isQuick} onClose={() => setQuick(false)} at={at} name={search.text} />
    </>
  )
}
