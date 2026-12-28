import { isForPrepared, type Item, type ItemRowProps } from '@/components/food'

export type AddRow = (item: Item) => Omit<ItemRowProps, 'item' | 'items'>

export interface RowActs {
  /** choosing several */
  isChoosing: boolean
  isPicked: boolean
  open: () => void
  add: () => Promise<boolean>
  toggle: () => void
  startChoosing: () => void
}

// The plus logs the amount of last time at once, the row opens the food, holding a row starts choosing several.
// A food with values for the prepared product always opens: its sheet says so.
export function addRow(item: Item, acts: RowActs): ReturnType<AddRow> {
  const { isChoosing, isPicked, open, add, toggle, startChoosing } = acts
  const mustOpen = item.kind === 'food' && isForPrepared(item.food)
  if (isChoosing) return { picked: isPicked, onOpen: mustOpen ? open : toggle }
  // false: nothing was logged, so the plus shows no check
  const openInstead = (): boolean => {
    open()
    return false
  }
  return {
    onOpen: open,
    onAdd: mustOpen ? openInstead : add,
    onHold: () => {
      startChoosing()
      if (!mustOpen) toggle()
    },
  }
}
