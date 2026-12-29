'use client'
import { useSearchParams } from 'next/navigation'
import { type ReactElement, useRef, useState } from 'react'
import { useFoodSearch, useItems } from '@/components/food'
import { SplitSheet } from '@/features/food/lines/SplitSheet'
import { Tray } from '@/features/food/lines/Tray'
import { FoodSheet } from '@/features/food/sheet/FoodSheet'
import { useWhere } from '@/features/food/useWhere'
import { useWide } from '@/page/app/useWide'
import { AddField } from './AddField'
import { AddHead } from './AddHead'
import { AddList } from './AddList'
import { AddMenu } from './AddMenu'
import { AddPane } from './AddPane'
import { LastSearches } from './LastSearches'
import { QuickSheet } from './QuickSheet'
import { useAddSettings } from './useAddSettings'
import { useBackStep } from './useBackStep'
import { useChoosing } from './useChoosing'
import { useOpened } from './useOpened'

export function AddScreen(): ReactElement {
  const [at, setAt] = useWhere()
  const isWide = useWide()
  const search = useFoodSearch({ initial: useSearchParams().get('q') ?? '' })
  const items = useItems()
  const choosing = useChoosing(items)
  const settings = useAddSettings()
  const { food, split, foundBy, open, close } = useOpened(items)
  const field = useRef<HTMLInputElement>(null)
  const [isSearching, setSearching] = useState(false)
  const [isQuick, setQuick] = useState(false)
  const showsSearches = isSearching && !search.active && !isWide
  const form = { food, date: at.date, meal: at.meal, sourceKind: foundBy, onClose: close }
  useBackStep(isSearching || choosing.isOn, isSearching ? leaveSearch : choosing.stop)

  function leaveSearch(): void {
    setSearching(false)
    search.setQ('')
    field.current?.blur()
  }

  return (
    <>
      <AddHead at={at} onAt={setAt} menu={<AddMenu settings={settings} onSeveral={choosing.start} />} />
      <div className="cols fadd">
        <div className="col !gap-0">
          <AddField
            ref={field}
            at={at}
            search={search}
            isSearching={isSearching}
            onOpen={() => setSearching(true)}
            onLeave={leaveSearch}
            autoFocus={settings.hasKeyboard}
          />
          {showsSearches ? (
            <LastSearches onSearch={search.setQ} />
          ) : (
            <AddList {...{ at, search, items, choosing, settings }} onOpen={open} onQuick={() => setQuick(true)} />
          )}
        </div>
        {isWide && <AddPane {...form} onSearch={search.setQ} />}
      </div>
      {choosing.isOn && <Tray list={choosing.list} at={at} onDone={choosing.stop} />}
      {!isWide && <FoodSheet open={!!food} placed {...form} />}
      <SplitSheet recipe={split} at={at} onClose={close} />
      <QuickSheet open={isQuick} onClose={() => setQuick(false)} at={at} name={search.text} />
    </>
  )
}
