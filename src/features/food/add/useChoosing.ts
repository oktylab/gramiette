import { useState } from 'react'
import { type EntrySource, type Item, itemId, type Items } from '@/components/food'
import { lineFromItem } from '@/features/food/lines/lineFrom'
import { type Lines, useLines } from '@/features/food/lines/useLines'
import { useApp } from '@/page/app/useApp'

export interface Choosing {
  isOn: boolean
  list: Lines
  has: (item: Item) => boolean
  toggle: (item: Item, foundBy: EntrySource) => void
  start: () => void
  stop: () => void
}

const keyOf = (item: Item): string => item.kind + itemId(item)

// Several foods picked first and logged together.
export function useChoosing(items: Items): Choosing {
  const { t } = useApp()
  const list = useLines()
  const [isOn, setOn] = useState(false)
  const has = (item: Item): boolean => list.lines.some(({ key }) => key === keyOf(item))
  return {
    isOn,
    list,
    has,
    toggle: (item, foundBy) => {
      const key = keyOf(item)
      if (has(item)) list.remove(key)
      else list.add(lineFromItem(item, items.facts(item), { key, foundBy }, t))
    },
    start: () => setOn(true),
    stop: () => {
      setOn(false)
      list.clear()
    },
  }
}
